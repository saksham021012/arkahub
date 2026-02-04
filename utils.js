/**
 * Utility functions for serial number generation, batching, and delays
 */

/**
 * Generates serial numbers from SN-000 to SN-499
 */
function generateSerialNumbers() {
    const serialNumbers = [];
    for (let i = 0; i < 500; i++) {
        serialNumbers.push(`SN-${String(i).padStart(3, '0')}`);
    }
    return serialNumbers;
}

/**
 * Splits an array into smaller chunks
 */
function createBatches(array, batchSize) {
    const batches = [];
    for (let i = 0; i < array.length; i += batchSize) {
        batches.push(array.slice(i, i + batchSize));
    }
    return batches;
}

/**
 * Pauses execution for the specified duration
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = {
    generateSerialNumbers,
    createBatches,
    sleep
};
