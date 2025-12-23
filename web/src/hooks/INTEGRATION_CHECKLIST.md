# Audio Recording Integration Checklist

Quick checklist for integrating the audio recording functionality into ECH/O.

## Pre-Integration

- [ ] Review `README.md` for complete API documentation
- [ ] Review `QUICK_START.md` for usage examples
- [ ] Review `AudioRecorder.example.tsx` for component reference

## Backend Setup

- [ ] Create endpoint: `POST /api/meetings/:meetingId/audio`
- [ ] Configure to accept `multipart/form-data`
- [ ] Set appropriate CORS headers if frontend/backend on different origins
- [ ] Set max upload size (recommend 50MB+)
- [ ] Handle audio file formats: webm/opus (preferred), mp4/aac (Safari)
- [ ] Test endpoint with curl or Postman

### Example Backend Endpoint (Express.js)
```javascript
app.post('/api/meetings/:meetingId/audio', upload.single('audio'), async (req, res) => {
  const { meetingId } = req.params;
  const audioFile = req.file; // multer

  // Save file or process
  // Return success
  res.json({ success: true, audioId: 'abc123' });
});
```

## Frontend Integration

### Step 1: Import Hooks
```typescript
import { useAudioRecorder, useAudioUpload } from '@/hooks';
```

### Step 2: Add to Component
```typescript
const recorder = useAudioRecorder({
  maxDurationSeconds: 300, // 5 minutes
  onError: (error) => console.error(error),
});

const uploader = useAudioUpload({
  meetingId: currentMeetingId,
  onSuccess: () => console.log('Upload complete'),
});
```

### Step 3: Add UI Controls
- [ ] "Start Recording" button
- [ ] "Stop Recording" button
- [ ] Duration display
- [ ] Error display
- [ ] Upload button/auto-upload
- [ ] Progress indicator (optional)

### Step 4: Handle Permission States
- [ ] Show permission request UI when needed
- [ ] Handle permission denial gracefully
- [ ] Provide clear instructions for enabling permission

## Testing Checklist

### Local Testing (Development)
- [ ] Test on Chrome (latest)
- [ ] Test on Firefox (latest)
- [ ] Test on Safari (latest) - verify mp4/aac format works
- [ ] Test on Edge (latest)
- [ ] Test permission prompt appears
- [ ] Test permission denial flow
- [ ] Test recording start/stop
- [ ] Test pause/resume
- [ ] Test duration tracking
- [ ] Test audio playback
- [ ] Test upload (to backend or mock)

### Error Scenarios
- [ ] No microphone connected
- [ ] Permission denied
- [ ] Recording too short (< 1 second)
- [ ] Recording too long (> max duration)
- [ ] Network error during upload
- [ ] Backend error response
- [ ] Page refresh during recording

### Edge Cases
- [ ] Multiple recordings in sequence
- [ ] Clear recording and re-record
- [ ] Switch tabs during recording
- [ ] Close tab during upload
- [ ] Slow network connection
- [ ] Very quiet audio
- [ ] Background noise

## Production Checklist

### Security
- [ ] Ensure site uses HTTPS (required for microphone access)
- [ ] Verify CORS settings are correct
- [ ] Check CSP headers don't block MediaRecorder
- [ ] Validate file uploads on backend
- [ ] Sanitize metadata fields

### Performance
- [ ] Test with 5-minute recordings
- [ ] Verify cleanup happens on unmount
- [ ] Check memory usage during long recordings
- [ ] Test upload of large files
- [ ] Monitor backend processing time

### UX
- [ ] Recording indicator is visible and clear
- [ ] Error messages are user-friendly
- [ ] Loading states are indicated
- [ ] Success feedback is provided
- [ ] Help text is available

### Accessibility
- [ ] All buttons have aria-labels
- [ ] Error messages have role="alert"
- [ ] Progress bars have aria-valuenow/min/max
- [ ] Keyboard navigation works
- [ ] Screen reader announces state changes

## Deployment

- [ ] Build passes without errors
- [ ] TypeScript checks pass
- [ ] Test on staging environment
- [ ] Test HTTPS certificate is valid
- [ ] Verify microphone access works on production domain
- [ ] Monitor error logs after deployment
- [ ] Have rollback plan ready

## Documentation

- [ ] Update user documentation with recording instructions
- [ ] Document browser requirements for users
- [ ] Add troubleshooting section to help docs
- [ ] Document permission settings for each browser

## Optional Enhancements

- [ ] Add visual waveform during recording
- [ ] Add audio device selection dropdown
- [ ] Implement automatic retry on upload failure
- [ ] Add recording persistence (localStorage)
- [ ] Implement background upload queue
- [ ] Add audio quality selector (bitrate)

## Troubleshooting Reference

If you encounter issues, check:

1. **Console Errors**: Browser console shows detailed error messages
2. **Network Tab**: Check upload requests and responses
3. **Browser Settings**: Verify microphone permissions
4. **HTTPS**: Ensure page is served over HTTPS
5. **Backend Logs**: Check server-side error messages

## Quick Test Script

```typescript
// Quick test without UI (paste in browser console)
import { useAudioRecorder, downloadAudioBlob } from '@/hooks';

const test = async () => {
  const { startRecording, stopRecording, audioBlob } = useAudioRecorder();

  console.log('Starting recording...');
  await startRecording();

  setTimeout(async () => {
    console.log('Stopping recording...');
    await stopRecording();

    if (audioBlob) {
      console.log('Recording successful!', audioBlob.size, 'bytes');
      downloadAudioBlob(audioBlob, 'test.webm');
    }
  }, 3000); // Record for 3 seconds
};

test();
```

## Support Resources

- `README.md` - Complete API documentation
- `QUICK_START.md` - Common usage patterns
- `AudioRecorder.example.tsx` - Production-ready component
- `useAudioRecorder.test.example.ts` - Test examples
- `IMPLEMENTATION_SUMMARY.md` - Architecture overview

## Sign-off

- [ ] Code reviewed
- [ ] Tests passing
- [ ] Documentation complete
- [ ] Staging tested
- [ ] Ready for production

---

**Last Updated**: 2025-12-22
**Status**: Ready for Integration
