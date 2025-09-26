# 🎤 Voice Features Documentation

## Overview
NeuroFetch now includes comprehensive voice interaction capabilities with Speech-to-Text and Text-to-Speech functionality.

## Features

### 🎤 Speech-to-Text (Voice Input)
- **Microphone Button**: Click the microphone button in the chat input to start voice recognition
- **Visual Feedback**: The button turns red and pulses while listening
- **Auto-Fill**: Spoken words automatically fill the text input field
- **Language**: Currently configured for English (US)
- **Browser Support**: Chrome, Edge, Safari (latest versions)

### 🔊 Text-to-Speech (Voice Output)
- **Auto-Read**: Bot responses are automatically read aloud when voice is enabled
- **Manual Control**: Click the "Read" button on any bot message to hear it spoken
- **Voice Selection**: Automatically selects the best available English voice
- **Clean Text**: Removes markdown, emojis, and formatting before speaking
- **Stop Control**: Click "Stop" button to interrupt ongoing speech

### 🎛️ Voice Controls
- **Voice Toggle**: Enable/disable all voice features with the "Voice ON/OFF" button
- **Status Indicators**: Real-time visual feedback for listening and speaking states
- **Permission Handling**: Clear error messages for microphone access issues

## Usage Instructions

### Getting Started
1. **Allow Microphone Access**: Grant permission when prompted by the browser
2. **Upload Documents**: Process your files as usual
3. **Voice Input**: Click 🎤 and speak your question
4. **Voice Output**: Bot responses will be read automatically

### Voice Input Steps
1. Click the 🎤 microphone button
2. Wait for the "Listening..." indicator
3. Speak clearly into your microphone
4. The text will appear in the input field
5. Click "Send" or press Enter

### Voice Output Control
- **Auto-speak**: Enabled by default when voice features are on
- **Manual speak**: Click 🔈 "Read" button on any message
- **Stop speaking**: Click ⏹️ "Stop" button during playback
- **Toggle voice**: Use "Voice ON/OFF" button to disable auto-speak

## Browser Compatibility

### ✅ Fully Supported
- **Chrome** (Desktop & Mobile)
- **Microsoft Edge** (Desktop & Mobile)
- **Safari** (Desktop & Mobile)

### ⚠️ Limited Support
- **Firefox**: Text-to-Speech only (no speech recognition)
- **Opera**: May have limited functionality

### ❌ Not Supported
- **Internet Explorer**
- **Older browser versions**

## Troubleshooting

### Microphone Issues
- **"Microphone access denied"**: Check browser permissions in settings
- **"No speech detected"**: Ensure microphone is working and speak clearly
- **"Network error"**: Check internet connection for cloud-based recognition

### Speech Output Issues
- **No sound**: Check system volume and browser audio permissions
- **Wrong voice**: Browser will auto-select best available voice
- **Interrupted speech**: Click the "Read" button again to restart

## Technical Details

### Speech Recognition
- **API**: Web Speech API (SpeechRecognition)
- **Mode**: Single utterance (non-continuous)
- **Language**: en-US
- **Timeout**: Automatic stop after silence

### Speech Synthesis
- **API**: Web Speech API (SpeechSynthesis)
- **Voice Selection**: Auto-selects English female voice if available
- **Settings**: Rate: 0.9, Pitch: 1.0, Volume: 0.8
- **Text Cleaning**: Removes markdown, emojis, and metadata

### Privacy & Security
- **Local Processing**: Speech recognition may use cloud services depending on browser
- **No Storage**: Voice data is not stored or transmitted to NeuroFetch servers
- **Permission Based**: Requires explicit user permission for microphone access

## Future Enhancements
- [ ] Multiple language support
- [ ] Voice command shortcuts
- [ ] Custom voice selection
- [ ] Speech rate/pitch controls
- [ ] Offline speech recognition
- [ ] Voice activity detection
