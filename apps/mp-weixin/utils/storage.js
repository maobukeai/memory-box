const core = require('./core');

const LEGACY_STATE_KEY = 'memory_box_state_v1';
const LEGACY_PHOTO_KEY = 'memory_box_photos_v1';

const KEY_META = 'mb_meta_v1';
const KEY_LOCATIONS = 'mb_locations_v1';
const KEY_ITEMS = 'mb_items_v1';
const KEY_PURCHASES = 'mb_purchases_v1';
const KEY_PLANS = 'mb_plans_v1';
const KEY_PHOTOS = 'mb_photos_v1';

function safeGet(key, fallback) {
  try {
    const val = wx.getStorageSync(key);
    return val === '' || val === undefined || val === null ? fallback : val;
  } catch (e) {
    return fallback;
  }
}

function safeSet(key, val) {
  wx.setStorageSync(key, val);
}

function loadData() {
  // 1) Try sharded storage first (avoids WeChat 1MB per-key limit)
  const meta = safeGet(KEY_META, null);
  const locations = safeGet(KEY_LOCATIONS, null);
  if (meta && Array.isArray(locations)) {
    const items = safeGet(KEY_ITEMS, []);
    const purchases = safeGet(KEY_PURCHASES, []);
    const plans = safeGet(KEY_PLANS, []);
    return {
      version: meta.version || core.SCHEMA_VERSION,
      updatedAt: meta.updatedAt || core.nowISO(),
      locations,
      tags: Array.isArray(meta.tags) ? meta.tags : [],
      items: Array.isArray(items) ? items : [],
      purchases: Array.isArray(purchases) ? purchases : [],
      plans: Array.isArray(plans) ? plans : [],
      settings: Object.assign({}, core.DEFAULT_OCR_SETTINGS, meta.settings || {}),
    };
  }

  // 2) Migrate transparently from legacy single-key storage
  const legacy = safeGet(LEGACY_STATE_KEY, null);
  if (legacy && Array.isArray(legacy.locations) && Array.isArray(legacy.items)) {
    const migrated = Object.assign({}, legacy, {
      plans: Array.isArray(legacy.plans) ? legacy.plans : [],
      settings: Object.assign({}, core.DEFAULT_OCR_SETTINGS, legacy.settings || {}),
    });
    saveData(migrated);
    try {
      wx.removeStorageSync(LEGACY_STATE_KEY);
    } catch (e) {
      // ignore
    }
    return migrated;
  }

  // 3) First launch: seed starter data
  const starter = core.createStarterLocationsData();
  saveData(starter);
  return starter;
}

function saveData(data) {
  try {
    safeSet(KEY_META, {
      version: data.version || core.SCHEMA_VERSION,
      updatedAt: data.updatedAt || core.nowISO(),
      tags: data.tags || [],
      settings: data.settings || core.DEFAULT_OCR_SETTINGS,
    });
    safeSet(KEY_LOCATIONS, data.locations || []);
    safeSet(KEY_ITEMS, data.items || []);
    safeSet(KEY_PURCHASES, data.purchases || []);
    safeSet(KEY_PLANS, data.plans || []);
  } catch (e) {
    wx.showToast({ title: '存储空间不足，请清理无引用照片或回收站', icon: 'none' });
  }
}

function getPhotoMap() {
  const map = safeGet(KEY_PHOTOS, null);
  if (map && typeof map === 'object') return map;
  const legacy = safeGet(LEGACY_PHOTO_KEY, null);
  if (legacy && typeof legacy === 'object') {
    try {
      safeSet(KEY_PHOTOS, legacy);
      wx.removeStorageSync(LEGACY_PHOTO_KEY);
    } catch (e) {
      // ignore
    }
    return legacy;
  }
  return {};
}

function savePhotoMap(map) {
  try {
    safeSet(KEY_PHOTOS, map);
  } catch (e) {
    // ignore
  }
}

function saveLocalPhoto(tempFilePath) {
  return new Promise((resolve) => {
    const id = core.createId('pho');
    const fs = wx.getFileSystemManager();
    fs.saveFile({
      tempFilePath,
      success(res) {
        const map = getPhotoMap();
        map[id] = res.savedFilePath;
        savePhotoMap(map);
        resolve({ photoId: id, path: res.savedFilePath });
      },
      fail() {
        const map = getPhotoMap();
        map[id] = tempFilePath;
        savePhotoMap(map);
        resolve({ photoId: id, path: tempFilePath });
      },
    });
  });
}

function getPhotoPath(photoId) {
  if (!photoId) return '';
  const map = getPhotoMap();
  return map[photoId] || '';
}

function getPhotoPaths(photoIds) {
  if (!Array.isArray(photoIds) || photoIds.length === 0) return [];
  const map = getPhotoMap();
  return photoIds.map((id) => map[id]).filter(Boolean);
}

function removeLocalPhoto(photoId) {
  if (!photoId) return;
  const map = getPhotoMap();
  const filePath = map[photoId];
  if (!filePath) return;
  delete map[photoId];
  savePhotoMap(map);
  try {
    wx.getFileSystemManager().unlink({ filePath, fail() {} });
  } catch (e) {
    // ignore
  }
}

function getStorageInfo(referencedIds) {
  let usedKB = 0;
  let limitKB = 10240;
  try {
    const info = wx.getStorageInfoSync();
    usedKB = info.currentSize || 0;
    limitKB = info.limitSize || 10240;
  } catch (e) {
    // ignore
  }
  const map = getPhotoMap();
  const keys = Object.keys(map);
  const refSet = referencedIds instanceof Set ? referencedIds : new Set(referencedIds || []);
  let orphanCount = 0;
  keys.forEach((id) => {
    if (!refSet.has(id)) orphanCount += 1;
  });
  return {
    usedKB,
    limitKB,
    photoCount: keys.length,
    orphanCount,
  };
}

function cleanupOrphanPhotos(referencedIds) {
  const map = getPhotoMap();
  const refSet = referencedIds instanceof Set ? referencedIds : new Set(referencedIds || []);
  let removed = 0;
  const fs = wx.getFileSystemManager();
  Object.keys(map).forEach((id) => {
    if (!refSet.has(id)) {
      const filePath = map[id];
      delete map[id];
      removed += 1;
      if (filePath) {
        try {
          fs.unlink({ filePath, fail() {} });
        } catch (e) {
          // ignore
        }
      }
    }
  });
  if (removed > 0) savePhotoMap(map);
  return removed;
}

module.exports = {
  loadData,
  saveData,
  saveLocalPhoto,
  getPhotoPath,
  getPhotoPaths,
  removeLocalPhoto,
  getStorageInfo,
  cleanupOrphanPhotos,
};
