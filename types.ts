
export interface ProjectFile {
  path: string;
  name: string;
  originalContent: string;
  convertedContent: string | null;
  status: 'pending' | 'converting' | 'completed' | 'error';
  error?: string;
}

export interface ConversionHistory {
  id: string;
  projectName: string;
  timestamp: number;
  files: ProjectFile[];
}

export interface AppState {
  files: ProjectFile[];
  selectedFilePath: string | null;
  isLoading: boolean;
  isProcessing: boolean;
  progress: number;
}
