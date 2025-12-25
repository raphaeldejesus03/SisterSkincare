// test-apis.ts
// Run with: npx ts-node test-apis.ts

// ⚠️ PASTE YOUR KEYS HERE
// For Roboflow: Use YOUR key from Settings, OR try the public key shown on the model page
const ROBOFLOW_API_KEY = 'h69SIJpbrBPE6IkKJsUC';  // Try this public key first, or use your own

// For Hugging Face: Use your token
const HUGGINGFACE_TOKEN = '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';  // paste your hf_ token here

// Test image URL
const TEST_IMAGE_URL = 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400';

async function testRoboflow() {
  console.log('🔍 Testing Roboflow API...');
  
  if (!ROBOFLOW_API_KEY) {
    console.log('❌ Roboflow failed: No API key set!');
    return false;
  }
  
  try {
    // Fetch test image
    const imageResponse = await fetch(TEST_IMAGE_URL);
    const imageBuffer = await imageResponse.arrayBuffer();
    const base64Image = Buffer.from(imageBuffer).toString('base64');
    
    // Exact endpoint from Roboflow API docs
    const url = `https://serverless.roboflow.com/acne-detection-yags7/12?api_key=${ROBOFLOW_API_KEY}`;
    console.log('   Endpoint: https://serverless.roboflow.com/acne-detection-yags7/12');
    
    const response = await fetch(url, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: base64Image,
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText.substring(0, 200)}`);
    }
    
    const data = await response.json();
    console.log('✅ Roboflow working!');
    console.log(`   Found ${data.predictions?.length || 0} detections`);
    if (data.predictions?.length > 0) {
      console.log(`   Classes found: ${[...new Set(data.predictions.map((p: any) => p.class))].join(', ')}`);
    }
    return true;
  } catch (error) {
    console.log('❌ Roboflow failed:', (error as Error).message);
    return false;
  }
}

async function testHuggingFace() {
  console.log('🤗 Testing Hugging Face API...');
  
  if (!HUGGINGFACE_TOKEN) {
    console.log('❌ Hugging Face failed: No token set!');
    console.log('   (This is optional - Roboflow alone can work for acne detection)');
    return false;
  }
  
  try {
    // Fetch test image
    const imageResponse = await fetch(TEST_IMAGE_URL);
    const imageBuffer = await imageResponse.arrayBuffer();
    
    // Use a model that supports Inference API
    const model = 'dima806/skin_types_image_detection';
    const url = `https://api-inference.huggingface.co/models/${model}`;
    console.log(`   Model: ${model}`);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${HUGGINGFACE_TOKEN}`,
      },
      body: imageBuffer,
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      
      if (response.status === 503) {
        console.log('⏳ Model is loading (cold start). Wait 30 sec and retry.');
        return false;
      }
      
      throw new Error(`HTTP ${response.status}: ${errorText.substring(0, 200)}`);
    }
    
    const data = await response.json();
    console.log('✅ Hugging Face working!');
    if (Array.isArray(data) && data.length > 0) {
      console.log(`   Skin type: ${data[0]?.label} (${Math.round((data[0]?.score || 0) * 100)}%)`);
    }
    return true;
  } catch (error) {
    console.log('❌ Hugging Face failed:', (error as Error).message);
    return false;
  }
}

async function runTests() {
  console.log('\n====== API Connection Tests ======\n');
  
  const roboflowOk = await testRoboflow();
  console.log('');
  const hfOk = await testHuggingFace();
  
  console.log('\n====== Results ======');
  console.log(`Roboflow:     ${roboflowOk ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Hugging Face: ${hfOk ? '✅ PASS' : '❌ FAIL (optional)'}`);
  
  if (roboflowOk) {
    console.log('\n🎉 Roboflow is working! You can proceed to Step 2.');
    console.log('   (Hugging Face is optional - we can add skin type detection later)\n');
  }
}

runTests();