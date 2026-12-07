const TNGLStorage = window.TNGLStorage;
const TNGLDomain = window.TNGLDomain;
const TNGLAppsScriptClient = window.TNGLAppsScriptClient;

// ==================== GOOGLE SHEETS LIVE SYNC CONFIG ====================
const STORAGE_KEYS = window.TNGLConfig.storageKeys;
const SITE_APPS_SCRIPT_URL = (window.SITE_DATA && window.SITE_DATA.APPS_SCRIPT_URL) || window.TNGLConfig.endpoints.appsScript || '';
const HAS_VALID_SITE_EXEC_URL = /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/i.test(String(SITE_APPS_SCRIPT_URL).trim());
const savedSheetUrl = TNGLStorage.getItem(STORAGE_KEYS.sheetUrl);
if (HAS_VALID_SITE_EXEC_URL && savedSheetUrl !== null && savedSheetUrl !== SITE_APPS_SCRIPT_URL) {
  TNGLStorage.removeItem(STORAGE_KEYS.sheetUrl);
}
let googleSheetUrl = HAS_VALID_SITE_EXEC_URL
  ? String(SITE_APPS_SCRIPT_URL).trim()
  : (savedSheetUrl === null ? String(SITE_APPS_SCRIPT_URL || '').trim() : savedSheetUrl);
const savedEmailDryRun = TNGLStorage.getItem(STORAGE_KEYS.emailDryRun);
let emailDryRunEnabled = savedEmailDryRun === null
  ? window.TNGLConfig.policy.emailDryRunDefault
  : savedEmailDryRun !== 'false';



// ==================== UNIFIED MULTI-JOINEE STATE (SYNCED BETWEEN PHONE & TEAMS) ====================
let joinees = [
  {
    id: 'j_shubhang',
    token: 'TNGL-7K9P2A',
    name: 'Shubhang Jha',
    empId: 'INT-2026',
    email: 'shubhang.jha@jsw.in',
    role: 'intern',
    doj: '01 Dec 2026',
    daysSinceDoj: 2,
    docs: { in_d1: true, in_d2: true, in_d3: true, in_d4: false },
    steps: { in_1: true, in_2: true, in_3: true, in_4: false },
    notifications: [
      {
        id: 'n_init_1',
        title: 'Welcome to JSW TNGL',
        body: 'Finish your documents and Day 1–3 steps.',
        time: '01 Dec · 9:00 AM',
        unread: false,
        urgent: false
      }
    ]
  },
  {
    id: 'j_priya',
    token: 'TNGL-4M2X8R',
    name: 'Priya Nair',
    empId: 'INT-2027',
    email: 'priya.nair@college.edu',
    role: 'intern',
    doj: '30 Nov 2026',
    daysSinceDoj: 3,
    docs: { in_d1: true, in_d2: true, in_d3: false, in_d4: false },
    steps: { in_1: true, in_2: true, in_3: false, in_4: false },
    notifications: [
      {
        id: 'n_init_2',
        title: 'PPE Kit Overdue',
        body: 'Visit Central PPE Store (Gate 2), 10:00 AM – 2:00 PM with safety slip.',
        time: 'Yesterday · 6:00 PM',
        unread: true,
        urgent: true
      }
    ]
  },
  {
    id: 'j_rohan',
    token: 'TNGL-9W5D1Q',
    name: 'Rohan Verma',
    empId: 'GET-4102',
    email: 'rohan.verma@gmail.com',
    role: 'new_joinee',
    doj: '28 Nov 2026',
    daysSinceDoj: 4,
    docs: { nj_d1: true, nj_d2: true, nj_d3: true, nj_d4: true },
    steps: { nj_1: true, nj_2: true, nj_3: true, nj_4: false, nj_5: false },
    notifications: [
      {
        id: 'n_init_3',
        title: 'Biometric & ID Overdue',
        body: 'Visit HR Block, Rm 104 (10:00 AM – 4:30 PM, Ext. 2104) with joining report & 2 photos.',
        time: 'Yesterday · 6:00 PM',
        unread: true,
        urgent: true
      }
    ]
  },
  {
    id: 'j_arjun',
    token: 'TNGL-3B8N6V',
    name: 'Arjun Kulkarni',
    empId: 'GET-4103',
    email: 'arjun.k@gmail.com',
    role: 'new_joinee',
    doj: '28 Nov 2026',
    daysSinceDoj: 4,
    docs: { nj_d1: true, nj_d2: true, nj_d3: true, nj_d4: false },
    steps: { nj_1: true, nj_2: true, nj_3: true, nj_4: false, nj_5: false },
    notifications: [
      {
        id: 'n_init_4',
        title: 'Biometric & ID Overdue',
        body: 'Visit HR Block, Rm 104 (10:00 AM – 4:30 PM, Ext. 2104) with joining report & 2 photos.',
        time: 'Yesterday · 6:00 PM',
        unread: true,
        urgent: true
      }
    ]
  },
  {
    id: 'j_kavya',
    token: 'TNGL-6H1C4T',
    name: 'Kavya Reddy',
    empId: 'GET-4104',
    email: 'kavya.reddy@gmail.com',
    role: 'new_joinee',
    doj: '26 Nov 2026',
    daysSinceDoj: 6,
    docs: { nj_d1: true, nj_d2: true, nj_d3: true, nj_d4: true },
    steps: { nj_1: true, nj_2: true, nj_3: true, nj_4: true, nj_5: true },
    notifications: []
  }
];

const savedRoster = TNGLStorage.readArray(STORAGE_KEYS.roster);
if (savedRoster && savedRoster.length) {
  const validSavedRoster = savedRoster.filter(joinee =>
    joinee && typeof joinee === 'object' && !Array.isArray(joinee) &&
    typeof joinee.id === 'string' && typeof joinee.token === 'string' &&
    typeof joinee.name === 'string' && joinee.name.trim() &&
    TNGLRosterSchema.validateOperations(joinee.operations)
  );
  if (validSavedRoster.length !== savedRoster.length) {
    throw new Error('Saved roster data has invalid fields and was not loaded.');
  }
  if (validSavedRoster.length) joinees = validSavedRoster;
}

let activeJoineeId = 'j_shubhang';
let activeQrJoineeId = null;
let phonePopupTimer = null;
let localEditLockUntil = 0;
let broadcastLockUntil = 0;
let lastBroadcastRaw = '';

let teamsAlerts = [
  {
    id: 'al_1',
    type: '6:00 PM Nudge',
    urgent: true,
    resolved: false,
    time: 'Yesterday · 6:00 PM',
    title: 'Nudge Requests for 3 Joinees',
    body: 'Example reminders; delivery is unconfirmed.'
  },
  {
    id: 'al_2',
    type: '8:00 AM Roster',
    urgent: false,
    resolved: false,
    time: 'Today · 8:00 AM',
    title: 'Gate 1 Roster Request',
    body: 'Example roster request; delivery is unconfirmed.'
  }
];

function readStoredArray(key) {
  return TNGLStorage.readArray(key);
}

function readStoredObject(key) {
  return TNGLStorage.readObject(key);
}

const savedTeamsAlerts = readStoredArray('tngl_teams_alerts');
let hasPersistedAlertState = !!(savedTeamsAlerts &&
  savedTeamsAlerts.every(a => a && typeof a === 'object' && a.id !== undefined));
if (hasPersistedAlertState) {
  teamsAlerts = savedTeamsAlerts.filter(a => a.id !== 'al_1' && a.id !== 'al_2');
}
const deletedAlertIds = new Set((readStoredArray('tngl_deleted_alert_ids') || []).map(String));

function persistTeamsAlerts() {
  TNGLStorage.setJson('tngl_teams_alerts', teamsAlerts);
  hasPersistedAlertState = true;
}

function persistDeletedAlertIds() {
  TNGLStorage.setJson('tngl_deleted_alert_ids', Array.from(deletedAlertIds));
}

function persistActiveJoineeSelection(joinee) {
  if (joinee && joinee.token) TNGLStorage.setItem(STORAGE_KEYS.activeJoineeToken, joinee.token);
}

function restoreActiveJoineeSelection() {
  const savedToken = TNGLStorage.getItem(STORAGE_KEYS.activeJoineeToken);
  const savedJoinee = savedToken && joinees.find(j => j.token.toLowerCase() === savedToken.toLowerCase());
  if (savedJoinee) activeJoineeId = savedJoinee.id;
  else if (!joinees.some(j => j.id === activeJoineeId) && joinees.length) activeJoineeId = joinees[0].id;
  if (savedJoinee || !savedToken) persistActiveJoineeSelection(getActiveJoinee());
}

function persistRosterLocally() {
  TNGLStorage.setJson(STORAGE_KEYS.roster, joinees);
}

function mergeSavedNotificationState(token, notifications) {
  const key = '$' + String(token || '').toLowerCase();
  const localState = readStoredObject('tngl_local_notifications');
  const localNotifications = Array.isArray(localState[key])
    ? localState[key].filter(n => n && n.id !== undefined)
    : [];
  const localIds = new Set(localNotifications.map(n => String(n.id)));
  const mergedNotifications = [
    ...localNotifications,
    ...(notifications || []).filter(n => !localIds.has(String(n.id)))
  ];
  const savedState = readStoredObject('tngl_notification_read_state');
  const readIds = new Set(Array.isArray(savedState[key])
    ? savedState[key].map(String)
    : []);
  return mergedNotifications.map(n =>
    n && n.id !== undefined && readIds.has(String(n.id)) ? { ...n, unread: false } : n
  );
}

function persistLocalJoineeNotification(joinee, notification) {
  const localState = readStoredObject('tngl_local_notifications');
  const key = '$' + String(joinee.token || '').toLowerCase();
  const notifications = Array.isArray(localState[key]) ? localState[key] : [];
  localState[key] = [
    notification,
    ...notifications.filter(n => n && n.id !== notification.id)
  ].slice(0, 60);
  TNGLStorage.setJson('tngl_local_notifications', localState);
}

function persistNotificationReadState(joinee) {
  const savedState = readStoredObject('tngl_notification_read_state');
  const key = '$' + String(joinee.token || '').toLowerCase();
  const readIds = new Set(Array.isArray(savedState[key]) ? savedState[key].map(String) : []);
  (joinee.notifications || []).forEach(n => {
    if (n && n.id !== undefined && !n.unread) readIds.add(String(n.id));
  });
  savedState[key] = Array.from(readIds);
  TNGLStorage.setJson('tngl_notification_read_state', savedState);
}

function restoreSavedNotificationReadStates() {
  joinees.forEach(j => {
    j.notifications = mergeSavedNotificationState(j.token, j.notifications || []);
  });
}

let currentViewMode = 'teams';
let activeTab = 'checklist';
let activeTeamsTab = 'tracker';
let teamsFilter = 'all';
let teamsRoleFilter = 'all';
let teamsOwnerFilter = 'all';
let teamsSearch = '';
let searchQuery = '';
let activePin = 'gate1';
let activeBusDir = 'to_plant';
let townshipCat = 'all';
let helpdeskCat = 'all';
let activeSupportSubTab = 'faqs';
let broadcastDismissed = false;
let activeBroadcastHtml = SITE_DATA.defaultBroadcast;
let activeBroadcastMeta = readStoredObject('tngl_broadcast_meta');
let isLockedByTokenUrl = false;
let bottleneckActionHistory = readStoredObject('tngl_bottleneck_action_history');
const expandedSteps = {};
const expandedFaqs = {};
