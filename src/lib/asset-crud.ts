import { apiJson } from './api-client';
import type { Asset } from './types';

type PersistAssetResult = {
  asset: Asset;
  mode: 'postgres' | 'demo';
};

export async function persistAsset(asset: Asset): Promise<PersistAssetResult> {
  return apiJson<PersistAssetResult>('/api/assets', { method: 'POST', body: JSON.stringify(asset) });
}

export async function deleteAsset(assetId: number): Promise<{ mode: 'postgres' | 'demo' }> {
  return apiJson<{ mode: 'postgres' | 'demo' }>(`/api/assets?id=${assetId}`, { method: 'DELETE' });
}

export type RenameAttachmentKind = 'photo' | 'document';

export type RenameAttachmentResult = {
  kind: RenameAttachmentKind;
  assetId: number;
  primary_photo_path?: string | null;
  primary_photo_url?: string | null;
  photo_paths?: string[];
  photo_urls?: string[];
  photo_names?: string[];
  document_paths?: string[];
  document_urls?: string[];
  document_names?: string[];
};

export async function renameAssetAttachment(payload: {
  assetId: number;
  kind: RenameAttachmentKind;
  filePath: string;
  newName: string;
}): Promise<RenameAttachmentResult> {
  return apiJson<RenameAttachmentResult>('/api/assets/attachments', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteAssetAttachment(payload: {
  assetId: number;
  kind: RenameAttachmentKind;
  filePath: string;
}): Promise<RenameAttachmentResult> {
  return apiJson<RenameAttachmentResult>('/api/assets/attachments', {
    method: 'DELETE',
    body: JSON.stringify(payload),
  });
}
