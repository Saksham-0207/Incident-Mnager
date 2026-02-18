// A simple automated test script to verify API health
const http = require('http');

console.log("⚡ Starting Automated Integration Tests...\n");

// Helper function to make requests
function makeRequest(path, method, data) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 5000,
            path: path,
            method: method,
            headers: { 'Content-Type': 'application/json' }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(body || '{}') }));
        });

        req.on('error', (e) => reject(e));
        if (data) req.write(JSON.stringify(data));
        req.end();
    });
}

async function runTests() {
    try {
        // TEST 1: Check if Server is Alive
        console.log("1️⃣  Testing Server Health...");
        const incidents = await makeRequest('/api/incidents', 'GET');
        if (incidents.status === 200) {
            console.log("✅ PASS: Server is responding and returning incidents.");
        } else {
            console.error("❌ FAIL: Server returned status " + incidents.status);
        }

        // TEST 2: Input Validation (Unit Logic)
        console.log("\n2️⃣  Testing Validation Logic (Should fail)...");
        const badRequest = await makeRequest('/api/incidents', 'POST', {
            title: "" // Empty title should fail
        });
        if (badRequest.status === 500 || badRequest.status === 400) { // Our backend sends 500 on error currently
            console.log("✅ PASS: Server correctly rejected invalid data.");
        } else {
            console.error("❌ FAIL: Server accepted bad data!");
        }

        console.log("\n🎉 All tests completed.");
        
    } catch (error) {
        console.error("❌ CRITICAL FAIL: Is the server running? " + error.message);
    }
}

runTests();