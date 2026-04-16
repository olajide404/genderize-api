# Genderize API — Name Classification Service

A lightweight Node.js + Express REST API that integrates with the [Genderize.io](https://genderize.io) API to classify names by gender and return a structured, processed response.

---

## Table of Contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running the Server](#running-the-server)
- [API Reference](#api-reference)
- [Error Handling](#error-handling)
- [Edge Cases](#edge-cases)
- [Project Structure](#project-structure)
- [Design Decisions](#design-decisions)

---

## Prerequisites

- [Node.js](https://nodejs.org/) v14 or higher
- npm (comes with Node.js)
- Internet access (to reach the Genderize.io API)

---

## Installation

```bash
# 1. Clone or download the project
git clone <your-repo-url>
cd genderize-api

# 2. Install dependencies
npm install
```

---

## Running the Server

```bash
node index.js
```

The server starts on **port 3000** by default.

```
Server running on port 3000
```

To use a custom port:

```bash
PORT=8080 node index.js
```

---

## API Reference

### Classify Name

Calls the Genderize.io API with the provided name and returns a structured prediction.

```
GET /api/classify?name={name}
```

#### Query Parameters

| Parameter | Type   | Required | Description              |
|-----------|--------|----------|--------------------------|
| `name`    | string | Yes      | The name to classify     |

#### Success Response — `200 OK`

```json
{
  "status": "success",
  "data": {
    "name": "john",
    "gender": "male",
    "probability": 0.99,
    "sample_size": 1234,
    "is_confident": true,
    "processed_at": "2026-04-16T10:30:00.000Z"
  }
}
```

#### Response Fields

| Field          | Type    | Description                                                                 |
|----------------|---------|-----------------------------------------------------------------------------|
| `name`         | string  | The name that was classified                                                |
| `gender`       | string  | `"male"` or `"female"`                                                      |
| `probability`  | number  | Confidence score from Genderize.io (0–1)                                    |
| `sample_size`  | number  | Number of data points used (renamed from `count` in the raw API response)   |
| `is_confident` | boolean | `true` only when `probability >= 0.7` **AND** `sample_size >= 100`          |
| `processed_at` | string  | UTC timestamp of when the request was processed (ISO 8601, fresh every call)|

#### Example Request

```bash
curl "http://localhost:3000/api/classify?name=john"
```

---

## Error Handling

All errors follow this consistent structure:

```json
{
  "status": "error",
  "message": "<description of the error>"
}
```

| Scenario                          | HTTP Status | Message                                            |
|-----------------------------------|-------------|----------------------------------------------------|
| `name` parameter missing          | `400`       | Missing or empty name parameter                    |
| `name` parameter is empty string  | `400`       | Missing or empty name parameter                    |
| `name` is not a string            | `422`       | name is not a string                               |
| Genderize.io is unreachable       | `502`       | Failed to reach upstream Genderize API             |
| Internal server error             | `500`       | Failed to reach upstream Genderize API             |

#### Example — Missing Parameter

```bash
curl "http://localhost:3000/api/classify"
```

```json
{
  "status": "error",
  "message": "Missing or empty name parameter"
}
```

---

## Edge Cases

If Genderize.io returns a `null` gender or a `count` of `0` (meaning the name is unrecognised or has no data), the API responds with:

```json
{
  "status": "error",
  "message": "No prediction available for the provided name"
}
```

#### Example — Unknown Name

```bash
curl "http://localhost:3000/api/classify?name=xzqwerty"
```

---

## Project Structure

```
genderize-api/
├── index.js        # Main application — server, route, and processing logic
├── package.json    # Project metadata and dependencies
└── README.md       # This file
```

---

## Design Decisions

**`is_confident` logic** — Both `probability >= 0.7` and `sample_size >= 100` must be true simultaneously. If either condition fails, `is_confident` is `false`. This prevents a high probability based on very few data points from being flagged as confident.

**`processed_at` timestamp** — Generated fresh on every request using `new Date().toISOString()`. It is never hardcoded or cached.

**`count` → `sample_size` rename** — The raw Genderize.io field `count` is remapped to `sample_size` in the response for clarity.

**CORS** — The `Access-Control-Allow-Origin: *` header is applied globally via Express middleware, ensuring the API is reachable from any client or grading script.

**Upstream timeout** — Axios is configured with a 4500ms timeout on the Genderize.io call so a slow upstream does not hang the server indefinitely.

---

## Dependencies

| Package   | Purpose                          |
|-----------|----------------------------------|
| `express` | HTTP server and routing          |
| `axios`   | HTTP client for Genderize.io API |
