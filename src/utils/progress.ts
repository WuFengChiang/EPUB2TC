import * as cliProgress from 'cli-progress';

/**
 * Progress display utility for EPUB conversion operations
 */
export class ProgressTracker {
  private singleFileBar: cliProgress.SingleBar | null = null;
  private batchBar: cliProgress.MultiBar | null = null;
  private currentBars: Map<string, cliProgress.SingleBar> = new Map();

  /**
   * Initialize progress bar for single file processing
   */
  initSingleFileProgress(filename: string, totalSteps: number = 100): void {
    this.singleFileBar = new cliProgress.SingleBar(
      {
        format: `Processing ${filename} |{bar}| {percentage}% | {value}/{total} | {status}`,
        barCompleteChar: '\u2588',
        barIncompleteChar: '\u2591',
        hideCursor: true,
        clearOnComplete: false,
        stopOnComplete: true,
      },
      cliProgress.Presets.shades_classic
    );

    this.singleFileBar.start(totalSteps, 0, {
      status: 'Starting...',
    });
  }

  /**
   * Update single file progress
   */
  updateSingleFileProgress(value: number, status: string = ''): void {
    if (this.singleFileBar) {
      this.singleFileBar.update(value, { status });
    }
  }

  /**
   * Complete single file progress
   */
  completeSingleFileProgress(status: string = 'Completed'): void {
    if (this.singleFileBar) {
      this.singleFileBar.update(this.singleFileBar.getTotal(), { status });
      this.singleFileBar.stop();
      this.singleFileBar = null;
    }
  }

  /**
   * Initialize progress tracking for batch processing
   */
  initBatchProgress(totalFiles: number): void {
    this.batchBar = new cliProgress.MultiBar(
      {
        format:
          ' {filename} |{bar}| {percentage}% | {value}/{total} | {status}',
        barCompleteChar: '\u2588',
        barIncompleteChar: '\u2591',
        hideCursor: true,
        clearOnComplete: false,
        stopOnComplete: true,
      },
      cliProgress.Presets.shades_grey
    );

    // Create overall progress bar
    const overallBar = this.batchBar.create(totalFiles, 0, {
      filename: 'Overall Progress',
      status: 'Starting batch...',
    });
    this.currentBars.set('overall', overallBar);
  }

  /**
   * Add a file to batch progress tracking
   */
  addFileToProgress(filename: string, totalSteps: number = 100): void {
    if (!this.batchBar) {
      throw new Error('Batch progress not initialized');
    }

    const fileBar = this.batchBar.create(totalSteps, 0, {
      filename: this.truncateFilename(filename),
      status: 'Waiting...',
    });

    this.currentBars.set(filename, fileBar);
  }

  /**
   * Update progress for a specific file in batch
   */
  updateFileProgress(
    filename: string,
    value: number,
    status: string = ''
  ): void {
    const bar = this.currentBars.get(filename);
    if (bar) {
      bar.update(value, {
        filename: this.truncateFilename(filename),
        status,
      });
    }
  }

  /**
   * Complete progress for a specific file in batch
   */
  completeFileProgress(filename: string, status: string = 'Completed'): void {
    const bar = this.currentBars.get(filename);
    if (bar) {
      bar.update(bar.getTotal(), {
        filename: this.truncateFilename(filename),
        status,
      });
    }
  }

  /**
   * Update overall batch progress
   */
  updateBatchProgress(completedFiles: number, status: string = ''): void {
    const overallBar = this.currentBars.get('overall');
    if (overallBar) {
      overallBar.update(completedFiles, {
        filename: 'Overall Progress',
        status,
      });
    }
  }

  /**
   * Complete batch progress
   */
  completeBatchProgress(status: string = 'All files processed'): void {
    if (this.batchBar) {
      const overallBar = this.currentBars.get('overall');
      if (overallBar) {
        overallBar.update(overallBar.getTotal(), {
          filename: 'Overall Progress',
          status,
        });
      }

      this.batchBar.stop();
      this.batchBar = null;
      this.currentBars.clear();
    }
  }

  /**
   * Stop all progress bars (cleanup)
   */
  stopAll(): void {
    if (this.singleFileBar) {
      this.singleFileBar.stop();
      this.singleFileBar = null;
    }

    if (this.batchBar) {
      this.batchBar.stop();
      this.batchBar = null;
      this.currentBars.clear();
    }
  }

  /**
   * Check if any progress tracking is active
   */
  isActive(): boolean {
    return this.singleFileBar !== null || this.batchBar !== null;
  }

  /**
   * Truncate filename for display
   */
  private truncateFilename(filename: string, maxLength: number = 25): string {
    if (filename.length <= maxLength) {
      return filename;
    }

    const extension = filename.split('.').pop() || '';
    const nameWithoutExt = filename.substring(0, filename.lastIndexOf('.'));
    const truncatedName =
      nameWithoutExt.substring(0, maxLength - extension.length - 4) + '...';

    return extension ? `${truncatedName}.${extension}` : truncatedName;
  }
}

/**
 * Predefined progress steps for EPUB conversion process
 */
export const CONVERSION_STEPS = {
  VALIDATION: 10,
  EXTRACTION: 20,
  PARSING: 30,
  CONVERSION: 60,
  REBUILDING: 80,
  SAVING: 90,
  VERIFICATION: 100,
} as const;

/**
 * Helper function to create a progress tracker instance
 */
export function createProgressTracker(): ProgressTracker {
  return new ProgressTracker();
}

/**
 * Helper function to get step description
 */
export function getStepDescription(step: number): string {
  if (step <= CONVERSION_STEPS.VALIDATION) return 'Validating EPUB file...';
  if (step <= CONVERSION_STEPS.EXTRACTION) return 'Extracting EPUB contents...';
  if (step <= CONVERSION_STEPS.PARSING) return 'Parsing HTML content...';
  if (step <= CONVERSION_STEPS.CONVERSION) return 'Converting Chinese text...';
  if (step <= CONVERSION_STEPS.REBUILDING)
    return 'Rebuilding EPUB structure...';
  if (step <= CONVERSION_STEPS.SAVING) return 'Saving converted file...';
  if (step < CONVERSION_STEPS.VERIFICATION) return 'Verifying output...';
  return 'Processing complete';
}
