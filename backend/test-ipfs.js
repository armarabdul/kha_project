// test-ipfs.js
require('dotenv').config();

(async () => {
  try {
    // dynamic import works with ESM-only packages from CommonJS
    const ipfsModule = await import('ipfs-http-client');
    const { create } = ipfsModule;

    const ipfsUrl = process.env.IPFS_API_URL || 'http://127.0.0.1:5001/api/v0';
    console.log('📡 Using IPFS URL:', ipfsUrl);

    const ipfs = create({ url: ipfsUrl });

    const buffer = Buffer.from(JSON.stringify({ title: "test", description: "local-ipfs" }));
    const result = await ipfs.add(buffer);

    // result shape may vary; try to extract CID safely
    const cid = result.cid?.toString?.() || result.path || result.cid;
    console.log('✅ CID:', cid);
    console.log('✅ Raw result:', result);
  } catch (error) {
    console.error('❌ Error:', error);
  }
})();
