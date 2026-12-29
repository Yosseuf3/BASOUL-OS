export type ArchitectureUploadKind = 'cad' | 'cad-json' | 'pdf' | 'image' | 'unsupported'
export type ArchitectureUploadEntry = 'cad' | 'pdf-image'

export interface ArchitectureUploadFileLike {
  name?: string
  type?: string
}

export type ArchitectureUploadValidation =
  | { ok: true; kind: ArchitectureUploadKind }
  | { ok: false; code: string; messageAr: string; messageEn: string }

export declare function classifyArchitectureUpload(
  file: ArchitectureUploadFileLike,
): { kind: ArchitectureUploadKind; extension: string }

export declare function validateArchitectureUpload(
  file: ArchitectureUploadFileLike,
  entry: ArchitectureUploadEntry,
): ArchitectureUploadValidation
