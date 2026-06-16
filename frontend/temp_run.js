const PORT = 65329;
const filePath = "c:/Users/KISHORE/OneDrive/Desktop/Student Sentiment Dashboard/frontend/src/components/StudentFeedback.jsx";

async function run() {
  try {
    // 1. Config Check
    console.log('--- Checking Config ---');
    const configRes = await fetch(`http://127.0.0.1:${PORT}/config`);
    const config = await configRes.json();
    console.log('Config:', config);

    // 2. Pre-scan
    console.log('\n--- Pre-ignore Scan ---');
    const preScanRes = await fetch(`http://127.0.0.1:${PORT}/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath })
    });
    const preScan = await preScanRes.json();
    console.log('Pre-scan findings:', JSON.stringify(preScan, null, 2));

    // 3. Ignore
    console.log('\n--- Suppressing Finding ---');
    const ignoreRes = await fetch(`http://127.0.0.1:${PORT}/ignore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filePath,
        ruleId: "typescript.react.portability.i18next.jsx-not-internationalized.jsx-not-internationalized",
        codeSnippet: '        return <span className="badge" style={{ backgroundColor: \'rgba(34, 197, 94, 0.1)\', color: \'var(--positive)\', marginLeft: \'6px\' }}>Resolved</span>;',
        lineNumber: 223,
        reason: "False Positive"
      })
    });
    const ignoreResult = await ignoreRes.json();
    console.log('Ignore Result:', ignoreResult);

    // 4. Post-scan
    console.log('\n--- Post-ignore Scan ---');
    const postScanRes = await fetch(`http://127.0.0.1:${PORT}/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath })
    });
    const postScan = await postScanRes.json();
    console.log('Post-scan findings:', JSON.stringify(postScan, null, 2));

    // 5. List Ignored
    console.log('\n--- Listing Ignored Findings ---');
    const ignoredRes = await fetch(`http://127.0.0.1:${PORT}/ignored`);
    const ignored = await ignoredRes.json();
    console.log('Ignored entries:', JSON.stringify(ignored, null, 2));

  } catch (e) {
    console.error('Error during run:', e);
  }
}

run();

