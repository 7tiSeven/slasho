/**
 * ECH/O OpenAI Services Usage Examples
 *
 * This file demonstrates how to use the transcription and MoM generation services.
 * These examples can be used for testing and integration reference.
 */

import { transcribeAudio, generateMom, convertToMarkdown } from './index';

/**
 * Example 1: Transcribe an audio file
 */
async function exampleTranscription() {
  console.log('Example 1: Audio Transcription\n');

  try {
    const audioFilePath = '/path/to/meeting.mp3';

    console.log('Transcribing audio file...');
    const result = await transcribeAudio(audioFilePath);

    console.log('\nTranscription Result:');
    console.log(`- Duration: ${result.duration} seconds`);
    console.log(`- Total segments: ${result.segments.length}`);
    console.log(`- Full text length: ${result.fullText.length} characters\n`);

    console.log('First 3 segments:');
    result.segments.slice(0, 3).forEach((segment, i) => {
      console.log(
        `  ${i + 1}. [${segment.start.toFixed(2)}s - ${segment.end.toFixed(2)}s]: ${segment.text}`
      );
    });

    console.log(`\nFull transcript:\n${result.fullText.substring(0, 200)}...`);

    return result;
  } catch (error: any) {
    console.error('Transcription failed:', error.message);
    console.error('Error code:', error.code);
    throw error;
  }
}

/**
 * Example 2: Generate Minutes of Meeting from transcript
 */
async function exampleMomGeneration() {
  console.log('\nExample 2: MoM Generation\n');

  // Sample transcript (in production, this comes from transcribeAudio)
  const transcript = `
    Alice: Good morning everyone. Let's get started with our project sync.
    Bob: Sounds good. I wanted to discuss the timeline for version 2.0.
    Alice: Yes, we need to ship by next Friday. That's our hard deadline.
    Bob: I can commit to that. I'll have the backend API ready by Wednesday.
    Alice: Perfect. Carol, can you handle the frontend integration?
    Carol: Absolutely. I'll need the API specs from Bob by Wednesday morning.
    Bob: I'll send them over on Tuesday evening.
    Alice: Great. One concern I have is the database migration. It might be risky.
    Carol: Good point. Should we do a dry run first?
    Alice: Yes, let's schedule that for Thursday. Bob, can you handle that?
    Bob: Sure thing. I'll coordinate with DevOps.
    Alice: Excellent. Any other questions or concerns?
    Carol: What about the documentation?
    Alice: Good catch. Carol, can you own that as well?
    Carol: Yes, I'll have it ready by Friday morning.
    Alice: Perfect. Thanks everyone!
  `;

  const notes = [
    'Version 2.0 must ship by Friday',
    'Database migration needs careful testing',
    'All team members confirmed availability',
  ];

  const participants = [
    { name: 'Alice', speakerLabel: 'SPEAKER_0' },
    { name: 'Bob', speakerLabel: 'SPEAKER_1' },
    { name: 'Carol', speakerLabel: 'SPEAKER_2' },
  ];

  // In production, these would be actual segment IDs from the database
  const segmentIds = [
    'seg_001',
    'seg_002',
    'seg_003',
    'seg_004',
    'seg_005',
    'seg_006',
  ];

  try {
    console.log('Generating Minutes of Meeting...');
    const result = await generateMom(transcript, notes, participants, segmentIds);

    console.log('\nMoM Generation Result:');
    console.log(`- Model used: ${result.modelUsed}`);
    console.log(`- Summary length: ${result.jsonContent.summary.length} characters`);
    console.log(`- Key points: ${result.jsonContent.keyPoints.length}`);
    console.log(`- Decisions: ${result.jsonContent.decisions.length}`);
    console.log(`- Action items: ${result.jsonContent.actionItems.length}`);
    console.log(`- Risks: ${result.jsonContent.risks.length}`);
    console.log(`- Questions: ${result.jsonContent.questions.length}`);
    console.log(`- Uncertainties: ${result.jsonContent.uncertainties.length}`);

    console.log('\n--- JSON Content ---');
    console.log(JSON.stringify(result.jsonContent, null, 2));

    console.log('\n--- Markdown Content ---');
    console.log(result.markdownContent);

    return result;
  } catch (error: any) {
    console.error('MoM generation failed:', error.message);
    console.error('Error code:', error.code);
    throw error;
  }
}

/**
 * Example 3: Convert existing MomContent to Markdown
 */
async function exampleMarkdownConversion() {
  console.log('\nExample 3: Markdown Conversion\n');

  // Sample MomContent (in production, this comes from generateMom)
  const momContent = {
    summary:
      'Team sync meeting to discuss version 2.0 timeline and assign responsibilities.',
    keyPoints: [
      {
        content: 'Version 2.0 has a hard deadline of next Friday',
        confidence: 1.0,
        evidenceSegmentIds: ['seg_001', 'seg_002'],
      },
      {
        content: 'Backend API will be ready by Wednesday',
        confidence: 0.95,
        evidenceSegmentIds: ['seg_003'],
      },
    ],
    decisions: [
      {
        content: 'Ship version 2.0 by next Friday',
        confidence: 1.0,
        evidenceSegmentIds: ['seg_001'],
      },
      {
        content: 'Perform database migration dry run on Thursday',
        confidence: 0.9,
        evidenceSegmentIds: ['seg_004'],
      },
    ],
    actionItems: [
      {
        content: 'Complete backend API implementation',
        confidence: 1.0,
        evidenceSegmentIds: ['seg_003'],
        assignee: 'Bob',
        dueDate: '2024-01-10',
      },
      {
        content: 'Send API specs to Carol',
        confidence: 1.0,
        evidenceSegmentIds: ['seg_003'],
        assignee: 'Bob',
        dueDate: '2024-01-09',
      },
      {
        content: 'Handle frontend integration',
        confidence: 1.0,
        evidenceSegmentIds: ['seg_003'],
        assignee: 'Carol',
        dueDate: null,
      },
      {
        content: 'Coordinate database migration dry run with DevOps',
        confidence: 1.0,
        evidenceSegmentIds: ['seg_004'],
        assignee: 'Bob',
        dueDate: '2024-01-11',
      },
      {
        content: 'Complete documentation',
        confidence: 1.0,
        evidenceSegmentIds: ['seg_005'],
        assignee: 'Carol',
        dueDate: '2024-01-12',
      },
    ],
    risks: [
      {
        content: 'Database migration could be risky',
        confidence: 0.85,
        evidenceSegmentIds: ['seg_004'],
      },
    ],
    questions: [],
    participantSummary: [
      {
        name: 'Alice',
        contributions:
          'Led the meeting, established timeline, assigned tasks, and raised database migration concerns.',
      },
      {
        name: 'Bob',
        contributions:
          'Committed to backend API development and database migration coordination.',
      },
      {
        name: 'Carol',
        contributions:
          'Took ownership of frontend integration and documentation.',
      },
    ],
    uncertainties: [
      'Exact time for database migration dry run not specified',
    ],
  };

  const markdown = convertToMarkdown(momContent);

  console.log('Converted Markdown:');
  console.log(markdown);

  return markdown;
}

/**
 * Example 4: End-to-end workflow
 */
async function exampleEndToEndWorkflow() {
  console.log('\nExample 4: End-to-End Workflow\n');

  const audioFilePath = '/path/to/meeting.mp3';

  try {
    // Step 1: Transcribe audio
    console.log('Step 1: Transcribing audio...');
    const transcriptionResult = await transcribeAudio(audioFilePath);
    console.log(`Transcription complete: ${transcriptionResult.segments.length} segments`);

    // Step 2: Prepare data for MoM generation
    const transcript = transcriptionResult.fullText;
    const notes = ['Important meeting notes can be added here'];

    // In a real application, participants would come from the database
    const participants = [
      { name: 'Alice' },
      { name: 'Bob' },
      { name: 'Carol' },
    ];

    // Generate segment IDs from transcription
    const segmentIds = transcriptionResult.segments.map((_, i) => `seg_${String(i).padStart(3, '0')}`);

    // Step 3: Generate MoM
    console.log('\nStep 2: Generating Minutes of Meeting...');
    const momResult = await generateMom(transcript, notes, participants, segmentIds);
    console.log('MoM generation complete');

    // Step 4: Display results
    console.log('\n--- Meeting Summary ---');
    console.log(momResult.jsonContent.summary);

    console.log('\n--- Key Decisions ---');
    momResult.jsonContent.decisions.forEach((decision, i) => {
      console.log(`${i + 1}. ${decision.content} (confidence: ${decision.confidence})`);
    });

    console.log('\n--- Action Items ---');
    momResult.jsonContent.actionItems.forEach((item, i) => {
      const assignee = item.assignee ? ` [${item.assignee}]` : '';
      const dueDate = item.dueDate ? ` (due: ${item.dueDate})` : '';
      console.log(`${i + 1}. ${item.content}${assignee}${dueDate}`);
    });

    console.log('\n--- Full Markdown Report ---');
    console.log(momResult.markdownContent);

    return {
      transcription: transcriptionResult,
      mom: momResult,
    };
  } catch (error: any) {
    console.error('Workflow failed:', error.message);
    throw error;
  }
}

/**
 * Example 5: Error handling patterns
 */
async function exampleErrorHandling() {
  console.log('\nExample 5: Error Handling Patterns\n');

  // Example 5a: Transcription errors
  try {
    await transcribeAudio('/nonexistent/file.mp3');
  } catch (error: any) {
    console.log('Transcription error handled:');
    console.log(`  Code: ${error.code}`);
    console.log(`  Message: ${error.message}`);
    console.log(`  Status: ${error.statusCode || 'N/A'}`);
  }

  // Example 5b: MoM generation errors
  try {
    await generateMom('', [], [], []);
  } catch (error: any) {
    console.log('\nMoM generation error handled:');
    console.log(`  Code: ${error.code}`);
    console.log(`  Message: ${error.message}`);
  }

  // Example 5c: Custom error handling
  try {
    const result = await transcribeAudio('/path/to/audio.mp3');
    // Process result...
  } catch (error: any) {
    if (error.code === 'RATE_LIMIT_EXCEEDED') {
      console.log('\nRate limit hit - implementing exponential backoff...');
      // Implement custom retry logic or queue the request
    } else if (error.code === 'AUTHENTICATION_FAILED') {
      console.log('\nAPI key invalid - please check configuration');
      // Alert admin, update config, etc.
    } else {
      console.log(`\nUnexpected error: ${error.message}`);
      // Generic error handling
    }
  }
}

/**
 * Run all examples
 * Uncomment the examples you want to test
 */
async function runExamples() {
  console.log('=== ECH/O OpenAI Services Examples ===\n');

  try {
    // Uncomment to run specific examples:

    // await exampleTranscription();
    // await exampleMomGeneration();
    // await exampleMarkdownConversion();
    // await exampleEndToEndWorkflow();
    // await exampleErrorHandling();

    console.log('\n=== All examples completed successfully ===');
  } catch (error) {
    console.error('\n=== Example execution failed ===');
    console.error(error);
    process.exit(1);
  }
}

// Export examples for testing
export {
  exampleTranscription,
  exampleMomGeneration,
  exampleMarkdownConversion,
  exampleEndToEndWorkflow,
  exampleErrorHandling,
};

// Run examples if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runExamples();
}
