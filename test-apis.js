const http = require('http');

const testEndpoint = (path) => {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:5000${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          console.log(`✅ ${path}`);
          console.log(`   Status: ${res.statusCode}`);
          console.log(`   Response:`, JSON.stringify(json).substring(0, 100) + '...\n');
          resolve(json);
        } catch (e) {
          console.log(`❌ ${path} - Invalid JSON`);
          reject(e);
        }
      });
    }).on('error', (err) => {
      console.log(`❌ ${path} - ${err.message}\n`);
      reject(err);
    });
  });
};

(async () => {
  console.log('🧪 Testing Dashboard Backend APIs\n');
  
  try {
    await testEndpoint('/api/health');
    await testEndpoint('/api/govt-schemes');
    await testEndpoint('/api/govt-schemes/1');
    await testEndpoint('/api/irrigation/crops');
    await testEndpoint('/api/machinery');
    await testEndpoint('/api/storage/tips?crop=wheat');
    await testEndpoint('/api/storage/warehouses');
    await testEndpoint('/api/storage/market-timing?crop=wheat');
    
    console.log('✅ All public endpoints working!\n');
  } catch (error) {
    console.error('Test failed:', error.message);
  }
})();
