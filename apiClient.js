const crypto = require('crypto');
const axios = require('axios');
require('dotenv').config();

const API_URL = 'http://localhost:3000/device/real/query';
const TOKEN = process.env.TOKEN;
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;


// MD5 signature creation - MD5(url + token + timestamp)
function generateSignature(url, token, timestamp) {
    const data = url + token + timestamp;
    return crypto.createHash('md5').update(data).digest('hex');
}


// delays between retries
async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Fetches device data from the API
async function queryDevices(snList) {
    const timestamp = Date.now().toString();
    const urlPath = '/device/real/query';
    const signature = generateSignature(urlPath, TOKEN, timestamp);

    const response = await axios.post(API_URL,
        { sn_list: snList },
        {
            headers: {
                'timestamp': timestamp,
                'signature': signature
            }
        }
    );

    return response.data;
}


// retry logic with exponential backoff (1s, 2s, 4s)
async function queryDevicesWithRetry(snList, retryCount = 0) {
    try {
        return await queryDevices(snList);
    } catch (error) {
        const isRetryable = isRetryableError(error);

        if (!isRetryable) {
            throw new Error(`Non-retryable error: ${error.message}`);
        }

        if (retryCount >= MAX_RETRIES) {
            throw new Error(`Failed after ${MAX_RETRIES} retries: ${error.message}`);
        }

        const backoffDelay = RETRY_DELAY * Math.pow(2, retryCount);

        console.log(`Request failed (attempt ${retryCount + 1}/${MAX_RETRIES}). Retrying in ${backoffDelay}ms...`);

        await sleep(backoffDelay);

        return queryDevicesWithRetry(snList, retryCount + 1);
    }
}


//only retry rate limiting or server side erros - save server cost
function isRetryableError(error) {
    // network errors (no response from server)
    if (!error.response) {
        return true;
    }

    const status = error.response.status;

    // retry on rate limiting and server errors
    if (status === 429 || status >= 500) {
        return true;
    }

    //no retry client errors (400, 404 etc)
    return false;
}

module.exports = {
    queryDevicesWithRetry
};