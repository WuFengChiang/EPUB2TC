import {
  ProgressTracker,
  CONVERSION_STEPS,
  createProgressTracker,
  getStepDescription,
} from '../../src/utils/progress';

// Mock cli-progress to avoid actual progress bar output during tests
jest.mock('cli-progress', () => ({
  SingleBar: jest.fn().mockImplementation(() => ({
    start: jest.fn(),
    update: jest.fn(),
    stop: jest.fn(),
    getTotal: jest.fn().mockReturnValue(100),
  })),
  MultiBar: jest.fn().mockImplementation(() => ({
    create: jest.fn().mockReturnValue({
      update: jest.fn(),
      getTotal: jest.fn().mockReturnValue(100),
    }),
    stop: jest.fn(),
  })),
  Presets: {
    shades_classic: {},
    shades_grey: {},
  },
}));

describe('ProgressTracker', () => {
  let progressTracker: ProgressTracker;

  beforeEach(() => {
    progressTracker = new ProgressTracker();
    jest.clearAllMocks();
  });

  afterEach(() => {
    progressTracker.stopAll();
  });

  describe('Single File Progress', () => {
    it('should initialize single file progress', () => {
      progressTracker.initSingleFileProgress('test.epub', 100);
      expect(progressTracker.isActive()).toBe(true);
    });

    it('should update single file progress', () => {
      progressTracker.initSingleFileProgress('test.epub', 100);
      progressTracker.updateSingleFileProgress(50, 'Converting...');

      // Progress should still be active
      expect(progressTracker.isActive()).toBe(true);
    });

    it('should complete single file progress', () => {
      progressTracker.initSingleFileProgress('test.epub', 100);
      progressTracker.completeSingleFileProgress('Done');

      // Progress should be inactive after completion
      expect(progressTracker.isActive()).toBe(false);
    });

    it('should handle update without initialization gracefully', () => {
      expect(() => {
        progressTracker.updateSingleFileProgress(50, 'Test');
      }).not.toThrow();
    });

    it('should handle completion without initialization gracefully', () => {
      expect(() => {
        progressTracker.completeSingleFileProgress('Test');
      }).not.toThrow();
    });
  });

  describe('Batch Progress', () => {
    it('should initialize batch progress', () => {
      progressTracker.initBatchProgress(5);
      expect(progressTracker.isActive()).toBe(true);
    });

    it('should add files to batch progress', () => {
      progressTracker.initBatchProgress(3);

      expect(() => {
        progressTracker.addFileToProgress('file1.epub', 100);
        progressTracker.addFileToProgress('file2.epub', 100);
        progressTracker.addFileToProgress('file3.epub', 100);
      }).not.toThrow();
    });

    it('should throw error when adding file without batch initialization', () => {
      expect(() => {
        progressTracker.addFileToProgress('file1.epub', 100);
      }).toThrow('Batch progress not initialized');
    });

    it('should update file progress in batch', () => {
      progressTracker.initBatchProgress(2);
      progressTracker.addFileToProgress('file1.epub', 100);

      expect(() => {
        progressTracker.updateFileProgress('file1.epub', 50, 'Converting...');
      }).not.toThrow();
    });

    it('should complete file progress in batch', () => {
      progressTracker.initBatchProgress(2);
      progressTracker.addFileToProgress('file1.epub', 100);

      expect(() => {
        progressTracker.completeFileProgress('file1.epub', 'Done');
      }).not.toThrow();
    });

    it('should update overall batch progress', () => {
      progressTracker.initBatchProgress(3);

      expect(() => {
        progressTracker.updateBatchProgress(1, '1 of 3 completed');
        progressTracker.updateBatchProgress(2, '2 of 3 completed');
      }).not.toThrow();
    });

    it('should complete batch progress', () => {
      progressTracker.initBatchProgress(2);
      progressTracker.completeBatchProgress('All done');

      expect(progressTracker.isActive()).toBe(false);
    });

    it('should handle file updates for non-existent files gracefully', () => {
      progressTracker.initBatchProgress(1);

      expect(() => {
        progressTracker.updateFileProgress('nonexistent.epub', 50, 'Test');
        progressTracker.completeFileProgress('nonexistent.epub', 'Test');
      }).not.toThrow();
    });
  });

  describe('General Methods', () => {
    it('should stop all progress bars', () => {
      progressTracker.initSingleFileProgress('test.epub', 100);
      progressTracker.initBatchProgress(2);

      expect(progressTracker.isActive()).toBe(true);

      progressTracker.stopAll();
      expect(progressTracker.isActive()).toBe(false);
    });

    it('should report inactive state initially', () => {
      expect(progressTracker.isActive()).toBe(false);
    });

    it('should truncate long filenames', () => {
      const tracker = new ProgressTracker();
      // Access private method through any cast for testing
      const truncated = (tracker as any).truncateFilename(
        'very-long-filename-that-exceeds-limit.epub',
        20
      );

      expect(truncated.length).toBeLessThanOrEqual(20);
      expect(truncated).toContain('...');
      expect(truncated).toContain('.epub');
    });

    it('should not truncate short filenames', () => {
      const tracker = new ProgressTracker();
      const filename = 'short.epub';
      const truncated = (tracker as any).truncateFilename(filename, 20);

      expect(truncated).toBe(filename);
    });
  });
});

describe('CONVERSION_STEPS', () => {
  it('should have correct step values', () => {
    expect(CONVERSION_STEPS.VALIDATION).toBe(10);
    expect(CONVERSION_STEPS.EXTRACTION).toBe(20);
    expect(CONVERSION_STEPS.PARSING).toBe(30);
    expect(CONVERSION_STEPS.CONVERSION).toBe(60);
    expect(CONVERSION_STEPS.REBUILDING).toBe(80);
    expect(CONVERSION_STEPS.SAVING).toBe(90);
    expect(CONVERSION_STEPS.VERIFICATION).toBe(100);
  });
});

describe('Helper Functions', () => {
  it('should create progress tracker instance', () => {
    const tracker = createProgressTracker();
    expect(tracker).toBeInstanceOf(ProgressTracker);
  });

  it('should return correct step descriptions', () => {
    expect(getStepDescription(5)).toBe('Validating EPUB file...');
    expect(getStepDescription(15)).toBe('Extracting EPUB contents...');
    expect(getStepDescription(25)).toBe('Parsing HTML content...');
    expect(getStepDescription(45)).toBe('Converting Chinese text...');
    expect(getStepDescription(75)).toBe('Rebuilding EPUB structure...');
    expect(getStepDescription(85)).toBe('Saving converted file...');
    expect(getStepDescription(95)).toBe('Verifying output...');
    expect(getStepDescription(100)).toBe('Processing complete');
  });

  it('should handle edge case step values', () => {
    expect(getStepDescription(10)).toBe('Validating EPUB file...');
    expect(getStepDescription(20)).toBe('Extracting EPUB contents...');
    expect(getStepDescription(30)).toBe('Parsing HTML content...');
    expect(getStepDescription(60)).toBe('Converting Chinese text...');
    expect(getStepDescription(80)).toBe('Rebuilding EPUB structure...');
    expect(getStepDescription(90)).toBe('Saving converted file...');
    expect(getStepDescription(101)).toBe('Processing complete');
  });
});
