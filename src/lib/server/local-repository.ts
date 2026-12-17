import 'server-only';

// Domain Repositories & Utilities
export {
  parseJson,
  normalizeAsset,
  getAssetsFromDb,
  getAssetCountFromDb,
  upsertAssetToDb,
  bulkUpsertAssetsToDb,
  deleteAssetFromDb,
  renameAssetAttachmentInDb,
  deleteAssetAttachmentInDb,
  getAssetKibDetailFromDb,
  getPrinterProfileFromDb,
  type AssetKibRecord,
} from '@/lib/server/repositories/asset-repository';

export {
  parseUtilizationMeta,
  normalizeUtilization,
  getUtilizationsFromDb,
  upsertUtilizationToDb,
  deleteUtilizationFromDb,
} from '@/lib/server/repositories/utilization-repository';

export {
  normalizeIssue,
  normalizeIssueProgress,
  ensureIssueProgressUploadColumns,
  getIssuesFromDb,
  upsertIssueToDb,
  deleteIssueFromDb,
  getIssueProgressFromDb,
  upsertIssueProgressToDb,
  deleteIssueProgressFromDb,
} from '@/lib/server/repositories/issue-repository';

export {
  findUserForLogin,
  updateOwnPassword,
  createPendingUserRegistration,
  getPendingRegistrationsFromDb,
  getAllUsersFromDb,
  approveUserRegistration,
  rejectUserRegistration,
} from '@/lib/server/repositories/user-repository';

export {
  getSatkerListFromDb,
  createSatkerInDb,
  updateSatkerInDb,
  deleteSatkerFromDb,
  invalidateSatkerCache,
} from '@/lib/server/repositories/satker-repository';

export {
  getBmnAssetsFromDb,
  getBmnItemByIdFromDb,
  upsertBmnAssetToDb,
  deleteBmnAssetFromDb,
} from '@/lib/server/repositories/bmn-repository';

export {
  getDisposalsFromDb,
  createDisposalInDb,
  updateDisposalStatusInDb,
  deleteDisposalFromDb,
  parseLampiranRecap,
} from '@/lib/server/repositories/disposal-repository';

export {
  ensureActivityLogsTable,
  extractRequestMeta,
  recordActivityLog,
  getActivityLogsFromDb,
  type RecordActivityLogInput,
  type ActivityLogQueryOptions,
} from '@/lib/server/repositories/activity-log-repository';



// Domain Services
export {
  fetchAllAssets,
  saveAsset,
  removeAsset,
} from '@/lib/server/services/asset-service';

export {
  fetchAllUtilizations,
  saveUtilization,
  removeUtilization,
} from '@/lib/server/services/utilization-service';

export {
  fetchAllIssues,
  saveIssue,
  removeIssue,
  fetchAllIssueProgress,
  saveIssueProgress,
} from '@/lib/server/services/issue-service';

export {
  authenticateUser,
  changeUserPassword,
  registerUser,
  fetchPendingUsers,
  fetchAllUsers,
  approveUser,
  rejectUser,
} from '@/lib/server/services/user-service';

export {
  getDashboardSummary as getDashboardSummaryFromDb,
  getMvpData as getMvpDataFromDb,
  invalidateMvpCache,
} from '@/lib/server/services/dashboard-service';
