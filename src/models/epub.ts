/**
 * EPUB相關型別定義
 * 定義EPUB檔案結構和元數據的TypeScript介面
 */

/**
 * EPUB檔案內容結構
 */
export interface EPUBContent {
  /** 檔案內容映射 - 檔案路徑對應檔案內容 */
  files: Map<string, Buffer>;
  /** EPUB元數據 */
  metadata: EPUBMetadata;
  /** 檔案清單 */
  manifest: ManifestItem[];
  /** 閱讀順序 */
  spine: SpineItem[];
  /** 目錄結構 */
  toc: TOCItem[];
}

/**
 * EPUB元數據
 */
export interface EPUBMetadata {
  /** 書籍標題 */
  title: string;
  /** 作者 */
  author: string;
  /** 語言代碼 (如: zh-CN, zh-TW) */
  language: string;
  /** 唯一識別碼 */
  identifier: string;
  /** 出版商 (可選) */
  publisher?: string;
  /** 書籍描述 (可選) */
  description?: string;
  /** 創建日期 (可選) */
  date?: string;
  /** 版權資訊 (可選) */
  rights?: string;
}

/**
 * 檔案清單項目
 */
export interface ManifestItem {
  /** 項目ID */
  id: string;
  /** 檔案路徑 */
  href: string;
  /** 媒體類型 (MIME type) */
  mediaType: string;
  /** 屬性 (可選) */
  properties?: string;
}

/**
 * 閱讀順序項目
 */
export interface SpineItem {
  /** 對應manifest中的項目ID */
  idref: string;
  /** 是否為線性閱讀 */
  linear?: boolean;
  /** 屬性 (可選) */
  properties?: string;
}

/**
 * 目錄項目
 */
export interface TOCItem {
  /** 目錄標題 */
  title: string;
  /** 連結路徑 */
  href: string;
  /** 子目錄項目 */
  children?: TOCItem[];
  /** 播放順序 (可選) */
  playOrder?: number;
}

/**
 * 驗證EPUBContent是否有效
 */
export function validateEPUBContent(content: any): content is EPUBContent {
  if (!content || typeof content !== 'object') {
    return false;
  }

  // 檢查必要屬性
  if (!(content.files instanceof Map)) {
    return false;
  }

  if (!content.metadata || !validateEPUBMetadata(content.metadata)) {
    return false;
  }

  if (
    !Array.isArray(content.manifest) ||
    !content.manifest.every(validateManifestItem)
  ) {
    return false;
  }

  if (
    !Array.isArray(content.spine) ||
    !content.spine.every(validateSpineItem)
  ) {
    return false;
  }

  if (!Array.isArray(content.toc) || !content.toc.every(validateTOCItem)) {
    return false;
  }

  return true;
}

/**
 * 驗證EPUBMetadata是否有效
 */
export function validateEPUBMetadata(metadata: any): metadata is EPUBMetadata {
  if (!metadata || typeof metadata !== 'object') {
    return false;
  }

  // 檢查必要字段
  const requiredFields = ['title', 'author', 'language', 'identifier'];
  for (const field of requiredFields) {
    if (typeof metadata[field] !== 'string' || metadata[field].trim() === '') {
      return false;
    }
  }

  // 檢查可選字段類型
  const optionalStringFields = ['publisher', 'description', 'date', 'rights'];
  for (const field of optionalStringFields) {
    if (metadata[field] !== undefined && typeof metadata[field] !== 'string') {
      return false;
    }
  }

  return true;
}

/**
 * 驗證ManifestItem是否有效
 */
export function validateManifestItem(item: any): item is ManifestItem {
  if (!item || typeof item !== 'object') {
    return false;
  }

  // 檢查必要字段
  if (typeof item.id !== 'string' || item.id.trim() === '') {
    return false;
  }

  if (typeof item.href !== 'string' || item.href.trim() === '') {
    return false;
  }

  if (typeof item.mediaType !== 'string' || item.mediaType.trim() === '') {
    return false;
  }

  // 檢查可選字段
  if (item.properties !== undefined && typeof item.properties !== 'string') {
    return false;
  }

  return true;
}

/**
 * 驗證SpineItem是否有效
 */
export function validateSpineItem(item: any): item is SpineItem {
  if (!item || typeof item !== 'object') {
    return false;
  }

  // 檢查必要字段
  if (typeof item.idref !== 'string' || item.idref.trim() === '') {
    return false;
  }

  // 檢查可選字段
  if (item.linear !== undefined && typeof item.linear !== 'boolean') {
    return false;
  }

  if (item.properties !== undefined && typeof item.properties !== 'string') {
    return false;
  }

  return true;
}

/**
 * 驗證TOCItem是否有效
 */
export function validateTOCItem(item: any): item is TOCItem {
  if (!item || typeof item !== 'object') {
    return false;
  }

  // 檢查必要字段
  if (typeof item.title !== 'string' || item.title.trim() === '') {
    return false;
  }

  if (typeof item.href !== 'string' || item.href.trim() === '') {
    return false;
  }

  // 檢查可選字段
  if (item.children !== undefined) {
    if (
      !Array.isArray(item.children) ||
      !item.children.every(validateTOCItem)
    ) {
      return false;
    }
  }

  if (item.playOrder !== undefined && typeof item.playOrder !== 'number') {
    return false;
  }

  return true;
}
