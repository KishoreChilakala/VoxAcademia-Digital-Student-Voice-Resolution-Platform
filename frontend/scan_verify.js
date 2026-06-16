const PORT = 65329;
const filePath = "c:/Users/KISHORE/OneDrive/Desktop/Student Sentiment Dashboard/frontend/src/components/StudentFeedback.jsx";

async function verify() {
  try {
    console.log('--- Running Scan Verification ---');
    const scanRes = await fetch(`http://127.0.0.1:${PORT}/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath })
    });
    const scan = await scanRes.json();
    console.log('Scan findings count:', scan.findings?.length);
    
    const targetLineFindings = scan.findings?.filter(f => {
      const line = f.location?.range?.textRange?.startLine;
      return line >= 220 && line <= 226;
    });

    console.log('Findings around line 223:', JSON.stringify(targetLineFindings, null, 2));
  } catch (e) {
    console.error('Error during verification:', e);
  }
}

verify();
