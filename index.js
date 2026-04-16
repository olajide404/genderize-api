const express = require("express");
const axios = require("axios");

const app = express();
const PORT = process.env.PORT || 3000;

// ─── CORS ────────────────────────────────────────────────────────────────────
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  next();
});

// ─── GET /api/classify ────────────────────────────────────────────────────────
app.get("/api/classify", async (req, res) => {
  const { name } = req.query;

  // 400 — missing or empty
  if (name === undefined || name === "") {
    return res.status(400).json({
      status: "error",
      message: "Missing or empty name parameter",
    });
  }

  // 422 — not a string (array, object, etc.)
  if (typeof name !== "string") {
    return res.status(422).json({
      status: "error",
      message: "name is not a string",
    });
  }

  let apiData;

  try {
    const response = await axios.get(
      `https://api.genderize.io/?name=${encodeURIComponent(name)}`,
      { timeout: 4500 } // stay well under 500 ms of OUR processing time
    );
    apiData = response.data;
  } catch (err) {
    const upstreamStatus = err.response?.status;
    const httpStatus = upstreamStatus ? 502 : 500;
    return res.status(httpStatus).json({
      status: "error",
      message: "Failed to reach upstream Genderize API",
    });
  }

  // Edge case — null gender or zero count
  if (apiData.gender === null || apiData.count === 0) {
    return res.status(200).json({
      status: "error",
      message: "No prediction available for the provided name",
    });
  }

  // Extract & rename
  const gender      = apiData.gender;
  const probability = apiData.probability;
  const sample_size = apiData.count;          // renamed from count

  // Confidence logic — BOTH conditions must pass
  const is_confident = probability >= 0.7 && sample_size >= 100;

  // Timestamp — UTC ISO 8601, generated fresh every request
  const processed_at = new Date().toISOString();

  return res.status(200).json({
    status: "success",
    data: {
      name: apiData.name,
      gender,
      probability,
      sample_size,
      is_confident,
      processed_at,
    },
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});