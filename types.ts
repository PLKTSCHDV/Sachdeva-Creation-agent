
export enum UploadStep {
  SHIRT = 'SHIRT',
  DUPATTA = 'DUPATTA',
  SALWAR = 'SALWAR',
  GENERATING = 'GENERATING',
  REVIEW = 'REVIEW',
  FINAL = 'FINAL',
  EDITING = 'EDITING'
}

export interface SuitData {
  shirtImage?: string;
  dupattaImage?: string;
  salwarImage?: string;
}

export interface GeneratedAsset {
  id: string;
  url: string;
  prompt: string;
}

export interface AppState {
  currentStep: UploadStep;
  suitData: SuitData;
  generatedImages: GeneratedAsset[];
  selectedImageIndex: number | null;
  error: string | null;
}
