# EnergyGrid Data Aggregator

A Node.js client that fetches telemetry data from 500 solar inverters via a rate-limited API.

## Prerequisites

- Node.js (v14 or higher)
- npm

## Installation

```bash
npm install
```

## Configuration

Create a `.env` file in the project root:

```
TOKEN=""
```

## Running the Application

### Start the Mock API Server (Terminal 1)
```bash
npm start
```

### Run the Aggregator Client (Terminal 2)
```bash
npm run aggregate
```

## Output

- **Console**: Real-time progress and summary statistics
- **File**: `aggregated_results.json` with complete telemetry data

## Implementation Approach

### Rate Limiting
- **Sequential requests** using `async/await` to ensure one request at a time
- **1-second delay** between requests using a custom `sleep()` function
- **Respects API limit**: Exactly 1 request per second

### Batching
- Splits 500 serial numbers into **50 batches** of 10 devices each
- Processes batches sequentially to maintain rate limit

### Security
- **MD5 signature** generated using Node.js built-in `crypto` module
- Formula: `MD5(url + token + timestamp)`
- Signature sent in request headers for authentication

### Error Handling
- **Smart retry logic** with exponential backoff (1s, 2s, 4s)
- **Retries only transient errors**: 429 rate limits, 5xx server errors, network failures
- **Fails fast** on client errors (4xx) that won't succeed on retry
- **Maximum 3 retries** per request before giving up

### Concurrency
- **No concurrent requests** - processes one batch at a time
- Uses `await` to ensure each request completes before starting the next
- Prevents rate limit violations by avoiding parallel requests
- Simple `for` loop with sequential execution

## Project Structure

```
├── utils.js          # Helper functions (serial number generation, batching, sleep)
├── apiClient.js      # API communication (signature, requests, retries)
├── aggregator.js     # Main application (orchestrates data fetching)
├── .env              # Environment variables (TOKEN)
└── aggregated_results.json  # Output file
```

## Assumptions

- **Rate limit is strict** - exactly 1 request per second, no burst allowance
- **Partial failures are acceptable** - if some batches fail, continue with others
- **Network is reliable** - transient errors(network, 429, 5xx) are retried, but persistent failures(4xx) are logged

## Key Features

✅ Custom rate limiting (no external libraries)  
✅ MD5 signature generation using built-in crypto  
✅ Exponential backoff for retries  
✅ Clean separation of concerns (modular architecture)  
✅ Comprehensive error handling  
✅ Progress tracking and detailed reporting
