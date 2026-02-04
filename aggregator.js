const fs = require('fs');
const { generateSerialNumbers, createBatches, sleep } = require('./utils');
const { queryDevicesWithRetry } = require('./apiClient');

const BATCH_SIZE = 10;
const RATE_LIMIT_DELAY = 1000;

// Fetches all batches with rate limiting
async function fetchAllBatches(batches) {
    const allResults = [];
    const startTime = Date.now();

    for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        const batchNumber = i + 1;

        try {
            const response = await queryDevicesWithRetry(batch);

            if (response.data && Array.isArray(response.data)) {
                allResults.push(...response.data);
                console.log(`Batch ${batchNumber}/${batches.length} completed (${response.data.length} devices)`);
            }

            if (i < batches.length - 1) {
                await sleep(RATE_LIMIT_DELAY);
            }
        } catch (error) {
            console.error(`Batch ${batchNumber}/${batches.length} failed:`, error.message);
        }
    }

    const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
    return { allResults, totalTime };
}

// Prints summary statistics
function printSummary(allResults, totalTime, batchCount) {
    console.log('\n' + '='.repeat(60));
    console.log('AGGREGATION COMPLETE');
    console.log('='.repeat(60));
    console.log(`Total devices fetched: ${allResults.length}/500`);
    console.log(`Total time: ${totalTime} seconds`);
    console.log(`Average time per request: ${(totalTime / batchCount).toFixed(2)} seconds`);
    console.log('='.repeat(60) + '\n');

    console.log('Sample Results (first 5 devices):');
    allResults.slice(0, 5).forEach((device, index) => {
        console.log(`  ${index + 1}. ${device.sn}: ${device.power}, Status: ${device.status}`);
    });

    const onlineDevices = allResults.filter(d => d.status === 'Online').length;
    const offlineDevices = allResults.filter(d => d.status === 'Offline').length;

    console.log('\nSummary stats:');
    console.log(`  Online devices: ${onlineDevices}`);
    console.log(`  Offline devices: ${offlineDevices}`);
    console.log(`  Success rate: ${((allResults.length / 500) * 100).toFixed(2)}%`);

    return { onlineDevices, offlineDevices };
}

// Saves results to JSON file
function saveResults(allResults, totalTime, onlineDevices, offlineDevices) {
    const outputFile = 'aggregated_results.json';
    const reportData = {
        timestamp: new Date().toISOString(),
        summary: {
            totalDevices: allResults.length,
            expectedDevices: 500,
            successRate: `${((allResults.length / 500) * 100).toFixed(2)}%`,
            onlineDevices,
            offlineDevices,
            executionTime: `${totalTime} seconds`
        },
        devices: allResults
    };

    fs.writeFileSync(outputFile, JSON.stringify(reportData, null, 2));
    console.log(`\nResults saved to: ${outputFile}`);
}

async function aggregateData() {
    console.log('Starting EnergyGrid Data Aggregator...\n');

    const serialNumbers = generateSerialNumbers();
    console.log(`Generated ${serialNumbers.length} serial numbers\n`);

    const batches = createBatches(serialNumbers, BATCH_SIZE);
    console.log(`Created ${batches.length} batches\n`);

    console.log(`Fetching data (1 request per second)...`);
    console.log(`Estimated time: ~${batches.length} seconds\n`);

    const { allResults, totalTime } = await fetchAllBatches(batches);
    const { onlineDevices, offlineDevices } = printSummary(allResults, totalTime, batches.length);
    saveResults(allResults, totalTime, onlineDevices, offlineDevices);

    return allResults;
}

if (require.main === module) {
    aggregateData()
        .then(() => {
            console.log('\nAggregation completed successfully!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('\nAggregation failed:', error);
            process.exit(1);
        });
}

module.exports = { aggregateData };