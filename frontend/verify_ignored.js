const PORT = 65329;

async function check() {
  try {
    console.log('--- Checking Config ---');
    const configRes = await fetch(`http://127.0.0.1:${PORT}/config`);
    const config = await configRes.json();
    console.log('Config:', config);

    console.log('\n--- Listing Ignored Findings ---');
    const ignoredRes = await fetch(`http://127.0.0.1:${PORT}/ignored`);
    const ignored = await ignoredRes.json();
    console.log('Ignored entries:', JSON.stringify(ignored, null, 2));
  } catch (e) {
    console.error('Error:', e);
  }
}

check();
