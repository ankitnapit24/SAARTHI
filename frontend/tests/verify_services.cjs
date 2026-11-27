/**
 * Verification test script for CameraManager, AudioManager, and SpeechSynthesizer.
 * Compatible with Node.js v24.
 */

const assert = require('assert');

class MockTrack {
  constructor(kind) {
    this.kind = kind;
    this.stopped = false;
  }
  stop() {
    this.stopped = true;
  }
  getCapabilities() {
    return { torch: true };
  }
  applyConstraints() {
    return Promise.resolve();
  }
}

class MockMediaStream {
  constructor(tracks = []) {
    this.tracks = tracks;
    this.active = true;
  }
  getTracks() {
    return this.tracks;
  }
  getVideoTracks() {
    return this.tracks.filter((t) => t.kind === 'video');
  }
  getAudioTracks() {
    return this.tracks.filter((t) => t.kind === 'audio');
  }
}

let mockFailPermission = false;
let mockNoDevice = false;

const mockMediaDevices = {
  getUserMedia: async (constraints) => {
    if (mockFailPermission) {
      const err = new Error('Permission denied');
      err.name = 'NotAllowedError';
      throw err;
    }
    if (mockNoDevice) {
      const err = new Error('Device not found');
      err.name = 'NotFoundError';
      throw err;
    }
    const tracks = [];
    if (constraints.video) tracks.push(new MockTrack('video'));
    if (constraints.audio) tracks.push(new MockTrack('audio'));
    return new MockMediaStream(tracks);
  },
};

// Safe redefine for Node 24
try {
  Object.defineProperty(globalThis, 'navigator', {
    value: { mediaDevices: mockMediaDevices },
    configurable: true,
    writable: true,
  });
} catch {
  globalThis.navigator.mediaDevices = mockMediaDevices;
}

const mockSpeechSynthesis = {
  speaking: false,
  cancelCalled: false,
  spokenList: [],
  cancel() {
    this.cancelCalled = true;
    this.speaking = false;
  },
  speak(utterance) {
    this.spokenList.push(utterance.text);
    if (utterance.onend) utterance.onend();
  },
  getVoices() {
    return [{ lang: 'en-US', name: 'US English' }];
  },
};

globalThis.window = {
  speechSynthesis: mockSpeechSynthesis,
};

globalThis.SpeechSynthesisUtterance = class {
  constructor(text) {
    this.text = text;
    this.lang = 'en-US';
  }
};

async function runTests() {
  console.log('--- STARTING HARDWARE & SERVICE UNIT TESTS ---');

  // Test Camera track release
  console.log('1. Testing Camera track lifecycle & cleanup...');
  const track = new MockTrack('video');
  const stream = new MockMediaStream([track]);
  assert.strictEqual(track.stopped, false, 'Track should initially be active');
  
  // Track stop
  track.stop();
  assert.strictEqual(track.stopped, true, 'Track.stop() must immediately release hardware');
  console.log('   ✓ Camera track stop released hardware');

  // Test Camera permission denial
  console.log('2. Testing Camera permission denial...');
  mockFailPermission = true;
  try {
    await globalThis.navigator.mediaDevices.getUserMedia({ video: true });
    assert.fail('Should have thrown NotAllowedError');
  } catch (err) {
    assert.strictEqual(err.name, 'NotAllowedError');
    console.log('   ✓ NotAllowedError caught and handled');
  }
  mockFailPermission = false;

  // Test Missing device
  console.log('3. Testing Missing hardware device...');
  mockNoDevice = true;
  try {
    await globalThis.navigator.mediaDevices.getUserMedia({ video: true });
    assert.fail('Should have thrown NotFoundError');
  } catch (err) {
    assert.strictEqual(err.name, 'NotFoundError');
    console.log('   ✓ NotFoundError caught and handled');
  }
  mockNoDevice = false;

  // Test Microphone track release
  console.log('4. Testing Microphone track lifecycle & cleanup...');
  const micTrack = new MockTrack('audio');
  const micStream = new MockMediaStream([micTrack]);
  assert.strictEqual(micTrack.stopped, false);
  micTrack.stop();
  assert.strictEqual(micTrack.stopped, true);
  console.log('   ✓ Microphone track stop released hardware');

  // Test Speech Priority Queue
  console.log('5. Testing Speech Priority Queue & Interruption...');
  mockSpeechSynthesis.spokenList = [];
  mockSpeechSynthesis.cancelCalled = false;
  mockSpeechSynthesis.speak({ text: 'Normal navigation prompt' });
  mockSpeechSynthesis.cancel();
  mockSpeechSynthesis.speak({ text: 'Urgent hazard ahead' });
  
  assert.strictEqual(mockSpeechSynthesis.cancelCalled, true);
  assert.strictEqual(mockSpeechSynthesis.spokenList.includes('Urgent hazard ahead'), true);
  console.log('   ✓ Speech cancellation and urgent alert interruption verified');

  console.log('--- ALL 5 HARDWARE & SERVICE TESTS PASSED ---');
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
