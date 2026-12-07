window.TNGLAppView = `<!-- ==================== TOP PRESENTATION MODE BAR ==================== -->
<div class="demo-mode-bar standalone-hidden" role="region" aria-label="Presentation Mode Switcher">
  <div class="demo-mode-label">
    <span style="width:8px;height:8px;border-radius:50%;background:#38BDF8;display:inline-block;"></span>
    <span>JSW TNGL · Offer-to-Day-1 &amp; Site Operations</span>
  </div>
  <div style="display:flex;align-items:center;gap:6px;">
    <button id="sheetSyncBtn" class="demo-mode-btn" style="background:rgba(16,185,129,0.2);color:#6EE7B7;border:1px solid rgba(16,185,129,0.4);" onclick="openSheetConnectModal()">Connect Sheet</button>
    <button id="exitQrPreviewBtn" class="demo-mode-btn" style="display:none;background:#C8102E;color:#FFFFFF;" onclick="exitSimulatedQrMode()">Exit QR View</button>
    <div class="demo-mode-pill-group">
      <button id="modeBtnMobile" class="demo-mode-btn" onclick="setViewMode('mobile')">Joinee App</button>
      <button id="modeBtnTeams" class="demo-mode-btn" onclick="setViewMode('teams')">HR View</button>
      <button id="modeBtnSplit" class="demo-mode-btn demo-pill-split active" onclick="setViewMode('split')">Split Sync</button>
    </div>
  </div>
</div>

<div id="workspaceWrap" class="workspace-wrap mode-split">
  <!-- ==================== 1. JOINEE MOBILE COMPANION ==================== -->
  <div id="appShell" class="app-shell auth-locked" role="application" aria-label="JSW Energy TNGL Onboarding Companion">
    <header class="top-header">
      <div>
        <h1 class="brand-title">JSW Energy</h1>
        <div id="brandSubText" class="brand-sub">TNGL · New Joinees</div>
      </div>
      <div class="header-actions">
        <button id="themeToggleBtn" class="icon-btn-header" onclick="toggleTheme()" aria-label="Toggle Dark or Light Mode" title="Toggle Dark/Light Mode">
          <svg id="themeIconSun" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="display:none;">
            <circle cx="12" cy="12" r="5"></circle>
            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"></path>
          </svg>
          <svg id="themeIconMoon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
          </svg>
        </button>

        <button id="notifBellBtn" class="icon-btn-header" onclick="openNotifModal()" aria-label="HR Reminders">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
          </svg>
          <span id="notifCountBadge" class="notif-badge">0</span>
        </button>

        <button id="joineeAccountBtn" class="icon-btn-header" onclick="toggleAccountProfileModal()" aria-label="Account Profile" title="Account Profile">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
        </button>

        <button class="sos-pill" onclick="toggleOverlay('sosOverlay')" aria-label="Emergency SOS">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
          </svg>
          <span>SOS</span>
        </button>
      </div>
    </header>

    <div class="search-strip">
      <div class="search-wrap">
        <span class="search-icon">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.3-4.3"></path>
          </svg>
        </span>
        <input id="searchInput" class="search-input" type="text" placeholder="Search steps, gates, buses, FAQs..." oninput="onSearch(this.value)" onkeydown="if(event.key==='Escape'){event.stopPropagation();clearSearch();}" />
        <button id="searchClearBtn" class="search-clear" onclick="clearSearch()" aria-label="Clear search">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"></path></svg>
        </button>
      </div>
    </div>

    <!-- Live In-Phone HR Nudge Popup Banner -->
    <div id="phoneNotifPopup" class="phone-notif-popup" onclick="openNotifModal(true)">
      <div style="width:26px;height:26px;border-radius:8px;background:rgba(200,16,46,0.22);color:#FCA5A5;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
      </div>
      <div style="flex:1;min-width:0;">
        <div id="phoneNotifTitle" style="font-size:11.5px;font-weight:700;color:#FFFFFF;">HR Reminder</div>
        <div id="phoneNotifBody" style="font-size:10.5px;color:#CBD5E1;margin-top:2px;line-height:1.35;">Tap to view</div>
      </div>
      <button onclick="event.stopPropagation();dismissPhonePopup();" style="color:#94A3B8;font-size:12px;padding:2px 4px;" aria-label="Dismiss notification">✕</button>
    </div>

    <div id="joineeAuthGate" class="auth-gate-overlay open" role="dialog" aria-modal="true" aria-labelledby="joineeAuthTitle">
      <form class="auth-gate-card auth-gate-minimal" onsubmit="submitJoineeLogin(event)">
        <div class="auth-gate-header">
          <div class="auth-brand-badge" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              <path d="m9 12 2 2 4-4"></path>
            </svg>
            <span>JSW Energy · TNGL</span>
          </div>
          <h2 id="joineeAuthTitle" class="auth-gate-title">TNGL Onboarding</h2>
          <p class="auth-gate-subtitle">Enter the ID and passcode from your email.</p>
        </div>
        <div class="auth-field-stack">
          <div class="field-group" style="margin:0;">
            <label class="field-label" for="joineeLoginToken">Candidate ID</label>
            <input id="joineeLoginToken" class="field-input" type="text" placeholder="TNGL-XXXX" required />
          </div>
          <div class="field-group" style="margin:0;">
            <label class="field-label" for="joineeLoginPasscode">6-Digit Passcode</label>
            <input id="joineeLoginPasscode" class="field-input" type="password" inputmode="numeric" maxlength="6" placeholder="••••••" required />
          </div>
          <div id="joineeLoginError" class="auth-error-msg" style="display:none;"></div>
          <button type="submit" class="btn-primary auth-submit-btn">Sign In</button>
        </div>
        <div id="joineeDevFillRow" class="auth-demo-link-row" style="display:none;">
          <button type="button" class="auth-demo-link" onclick="quickFillJoineeDemo()">Fill test credentials</button>
        </div>
        <div class="auth-help-foot">Need access help? Refer to your welcome email or reach HR Desk · Ext. 2104</div>
      </form>
    </div>

    <div id="accountProfileOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('accountProfileOverlay')">
      <div class="modal-box account-profile-card">
        <div class="overlay-head">
          <div>
            <h3 class="section-title" style="font-size:14px;">Candidate Profile</h3>
            <div class="section-sub">Standalone TNGL Portal Session</div>
          </div>
          <button class="close-btn" type="button" onclick="closeOverlay('accountProfileOverlay')">✕</button>
        </div>
        <div class="account-profile-rows">
          <div class="account-profile-row"><span>Candidate Name</span><strong id="accountProfileName">—</strong></div>
          <div class="account-profile-row"><span>Candidate ID</span><strong id="accountProfileToken">—</strong></div>
          <div class="account-profile-row"><span>Track</span><strong id="accountProfileTrack">—</strong></div>
          <div class="account-profile-row"><span>Joining Date (DOJ)</span><strong id="accountProfileDoj">—</strong></div>
        </div>
        <button type="button" class="btn-danger-soft account-signout-btn" onclick="lockJoineeSession()">Sign Out</button>
      </div>
    </div>

    <div id="phoneReportToast" class="phone-report-toast" role="status" aria-live="polite" onclick="this.classList.remove('visible')"></div>
    <main class="main-content">
      <div id="globalSearchResults" class="search-results-panel" style="display:none;" role="region" aria-label="Search Results"></div>
      <!-- TAB 1: MY ONBOARDING -->
      <section id="tab-checklist" class="tab-panel active">
        <div id="roleSwitcherWrap" class="segmented-wrap" role="tablist" aria-label="Switch Portal">
          <button id="roleNewJoinee" class="segment-btn" onclick="switchRole('new_joinee')">New Joinees</button>
          <button id="roleIntern" class="segment-btn active" onclick="switchRole('intern')">Interns</button>
        </div>

        <!-- Clean Profile & Live Connectivity Strip -->
        <div class="token-profile-bar">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <div id="tokenAvatar" class="token-avatar">—</div>
            <div style="min-width:0;">
              <div id="tokenProfileName" style="font-size:11.5px;font-weight:700;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">—</div>
              <div id="tokenProfileMeta" style="font-size:10px;color:#64748B;">—</div>
            </div>
          </div>
          <div id="connectivityPill" class="token-pill" title="Device connection status">
            <span class="conn-dot"></span>
            <span id="connectivityText">Live</span>
          </div>
        </div>

        <div id="broadcastBanner" class="notice-banner">
          <div class="notice-text" id="broadcastBannerText">
            <strong>Safety Induction:</strong> Tomorrow 9:30 AM · Safety Center
          </div>

        </div>

        <div class="hero-card">
          <div class="hero-top">
            <div>
              <h2 id="heroTitle" class="hero-title">Onboarding Checklist</h2>
              <div id="heroSubtitle" class="hero-sub">HR sync · pending</div>
            </div>
            <div id="heroCount" class="hero-count">0 of 0 tasks done</div>
          </div>
          <div class="progress-track">
            <div id="heroProgressBar" class="progress-fill"></div>
          </div>
          <div class="next-up-box">
            <div style="min-width:0;">
              <div class="next-up-label">Up next</div>
              <div id="nextUpTitle" class="next-up-val">—</div>
            </div>
            <button id="nextUpJumpBtn" class="next-up-cta" onclick="jumpToNextStep()">Open →</button>
          </div>

        </div>

        <div class="card documents-carry-card" aria-labelledby="documentsToCarryTitle">
          <div class="documents-carry-header">
            <div>
              <h2 id="documentsToCarryTitle" class="section-title">Documents to Carry</h2>
              <div class="section-sub">Mandatory joining-day checklist (PDF)</div>
            </div>
            <a class="teams-btn-secondary" href="./docs/JSW-TNGL-Joining-Documents-Checklist.pdf" download="JSW-TNGL-Joining-Documents-Checklist.pdf" style="text-decoration:none;display:inline-flex;align-items:center;">Download</a>
          </div>
        </div>
        <div id="checklistContainer" style="display:flex;flex-direction:column;gap:7px;"></div>
      </section>

      <!-- TAB 2: MAPS, BUSES & TOWNSHIP -->
      <section id="tab-site" class="tab-panel">
        <div class="site-quick-tip" role="note" aria-label="Site Quick Tip">
          <strong>Quick Tip:</strong> Carry ID/Pass · Arrive 10 mins before bus departure
        </div>

        <div class="support-sub-switch site-sub-switch" role="tablist" aria-label="Maps, Buses and Township">
          <button id="siteSubMapBtn" class="support-sub-btn active" onclick="switchSiteSubTab('map')">Site Guide</button>
          <button id="siteSubBusBtn" class="support-sub-btn" onclick="switchSiteSubTab('buses')">Buses</button>
          <button id="siteSubTownshipBtn" class="support-sub-btn" onclick="switchSiteSubTab('township')">Township</button>
        </div>

        <div id="siteSubMapPanel" class="site-sub-panel active">
          <div class="card">
            <div class="map-header">
              <div>
                <h2 class="section-title">TNGL Plant &amp; Gate Map</h2>
                <div class="section-sub">Tap any pin or zone below for stop details</div>
              </div>
              <span class="badge badge-blue">5 Stops</span>
            </div>
            <div class="map-canvas-wrap">
              <svg class="map-svg" viewBox="0 0 360 198" role="img" aria-label="JSW Vijayanagar TNGL schematic map">
                <rect class="map-zone-plant" x="10" y="10" width="222" height="178" rx="8" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="1.2" />
                <text class="map-zone-plant-title" x="20" y="24" font-size="8.5" font-weight="700" fill="#1E40AF" letter-spacing="0.04em">PLANT &amp; ADMIN ZONE</text>

                <rect class="map-zone-township" x="242" y="10" width="108" height="178" rx="8" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1.2" />
                <text class="map-zone-township-title" x="252" y="24" font-size="8.5" font-weight="700" fill="#065F46" letter-spacing="0.04em">TOWNSHIP</text>

                <path class="map-road-main" d="M 56 156 L 56 96 L 122 96 L 122 52" fill="none" stroke="#94A3B8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
                <path class="map-road-main" d="M 122 96 L 182 96 L 182 138" fill="none" stroke="#94A3B8" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
                <path class="map-road-branch" d="M 122 96 L 296 96 L 296 138" fill="none" stroke="#0055A4" stroke-width="2.5" stroke-dasharray="4 3" stroke-linecap="round" stroke-linejoin="round" />

                <g class="map-pin-group" onclick="selectPin('gate1')">
                  <circle id="pin-ring-gate1" cx="56" cy="156" r="15" fill="rgba(56,189,248,0.28)" stroke="#38BDF8" stroke-width="1.5" opacity="1" />
                  <circle cx="56" cy="156" r="9.5" fill="#0055A4" stroke="#FFFFFF" stroke-width="2" />
                  <text x="56" y="159" text-anchor="middle" font-size="8.5" font-weight="700" fill="#FFFFFF">1</text>
                  <text id="pin-label-gate1" x="56" y="177" text-anchor="middle" class="pin-label-text active">Main Gate 1</text>
                </g>

                <g class="map-pin-group" onclick="selectPin('safety')">
                  <circle id="pin-ring-safety" cx="56" cy="84" r="15" fill="rgba(56,189,248,0.28)" stroke="#38BDF8" stroke-width="1.5" opacity="0" />
                  <circle cx="56" cy="84" r="9.5" fill="#0055A4" stroke="#FFFFFF" stroke-width="2" />
                  <text x="56" y="87" text-anchor="middle" font-size="8.5" font-weight="700" fill="#FFFFFF">2</text>
                  <text id="pin-label-safety" x="56" y="66" text-anchor="middle" class="pin-label-text">Safety &amp; OHC</text>
                </g>

                <g class="map-pin-group" onclick="selectPin('hr')">
                  <circle id="pin-ring-hr" cx="122" cy="48" r="15" fill="rgba(56,189,248,0.28)" stroke="#38BDF8" stroke-width="1.5" opacity="0" />
                  <circle cx="122" cy="48" r="9.5" fill="#0055A4" stroke="#FFFFFF" stroke-width="2" />
                  <text x="122" y="51" text-anchor="middle" font-size="8.5" font-weight="700" fill="#FFFFFF">3</text>
                  <text id="pin-label-hr" x="142" y="51" text-anchor="start" class="pin-label-text">HR Rm 104</text>
                </g>

                <g class="map-pin-group" onclick="selectPin('ohc')">
                  <circle id="pin-ring-ohc" cx="182" cy="138" r="15" fill="rgba(56,189,248,0.28)" stroke="#38BDF8" stroke-width="1.5" opacity="0" />
                  <circle cx="182" cy="138" r="9.5" fill="#0F766E" stroke="#FFFFFF" stroke-width="2" />
                  <text x="182" y="141" text-anchor="middle" font-size="8.5" font-weight="700" fill="#FFFFFF">4</text>
                  <text id="pin-label-ohc" x="182" y="159" text-anchor="middle" class="pin-label-text">Plant Canteen</text>
                </g>

                <g class="map-pin-group" onclick="selectPin('township')">
                  <circle id="pin-ring-township" cx="296" cy="138" r="15" fill="rgba(56,189,248,0.28)" stroke="#38BDF8" stroke-width="1.5" opacity="0" />
                  <circle cx="296" cy="138" r="9.5" fill="#0F766E" stroke="#FFFFFF" stroke-width="2" />
                  <text x="296" y="141" text-anchor="middle" font-size="8.5" font-weight="700" fill="#FFFFFF">5</text>
                  <text id="pin-label-township" x="296" y="159" text-anchor="middle" class="pin-label-text">Township Drop</text>
                </g>
              </svg>
            </div>
          </div>
          <div id="siteZoneSelector" class="zone-selector-pills zone-selector-5" role="tablist" aria-label="Plant Map Zones">
            <button type="button" class="zone-pill-btn active" data-pin="gate1" onclick="selectPin('gate1')">1. Gate 1</button>
            <button type="button" class="zone-pill-btn" data-pin="safety" onclick="selectPin('safety')">2. Safety &amp; OHC</button>
            <button type="button" class="zone-pill-btn" data-pin="hr" onclick="selectPin('hr')">3. HR Rm 104</button>
            <button type="button" class="zone-pill-btn" data-pin="ohc" onclick="selectPin('ohc')">4. Canteen</button>
            <button type="button" class="zone-pill-btn" data-pin="township" onclick="selectPin('township')">5. Township</button>
          </div>
          <div id="pinDetailCard" class="card card-pad"></div>
        </div>

        <div id="siteSubBusPanel" class="site-sub-panel">
          <div id="nextShuttleBanner" class="next-shuttle-banner"></div>
          <div class="dir-toggle-wrap">
            <button id="dirToPlant" class="dir-btn active" onclick="setBusDir('to_plant')">Township → Plant</button>
            <button id="dirToTownship" class="dir-btn" onclick="setBusDir('to_township')">Plant → Township</button>
          </div>

          <div id="busListCard" class="card"></div>
        </div>

        <div id="siteSubTownshipPanel" class="site-sub-panel">
          <div>
            <h2 class="section-title">Vidyanagar Township</h2>
            <div class="section-sub">Stay, meals, medical &amp; sports</div>
          </div>

          <div class="filter-pills" id="townshipFilters">
            <button class="filter-pill active" data-cat="all" onclick="setTownshipFilter('all')">All</button>
            <button class="filter-pill" data-cat="housing" onclick="setTownshipFilter('housing')">Housing</button>
            <button class="filter-pill" data-cat="food" onclick="setTownshipFilter('food')">Dining</button>
            <button class="filter-pill" data-cat="medical" onclick="setTownshipFilter('medical')">Medical</button>
            <button class="filter-pill" data-cat="recreation" onclick="setTownshipFilter('recreation')">Recreation</button>
          </div>

          <div id="townshipList" style="display:flex;flex-direction:column;gap:7px;"></div>
        </div>
      </section>

      <!-- TAB 4: HELP & FAQS -->
      <section id="tab-helpdesk" class="tab-panel">
        <div class="support-sub-switch" role="tablist" aria-label="Help and FAQs Section">
          <button id="subTabFaqBtn" class="support-sub-btn active" onclick="switchSupportSubTab('faqs')">
            <span id="faqTabLabel">FAQs</span>
            <span id="faqTabCount" class="badge badge-blue" style="padding:1px 5px;font-size:9px;">6</span>
          </button>
          <button id="subTabDeskBtn" class="support-sub-btn" onclick="switchSupportSubTab('desks')">
            <span>Helpdesks</span>
            <span class="badge badge-blue" style="padding:1px 5px;font-size:9px;">5</span>
          </button>
        </div>

        <!-- Sub-view A: Clean Role-Specific FAQs -->
        <div id="supportFaqsPane" style="display:flex;flex-direction:column;gap:7px;">
          <div>
            <h2 id="faqSectionTitle" class="section-title">FAQs</h2>
            <div id="faqSectionSub" class="section-sub">Tap a question to expand</div>
          </div>
          <div id="faqList" style="display:flex;flex-direction:column;gap:6px;"></div>
        </div>

        <!-- Sub-view B: Clean Site Helpdesk Contacts -->
        <div id="supportDesksPane" style="display:none;flex-direction:column;gap:7px;">
          <div>
            <h2 class="section-title">Site Helpdesks</h2>
            <div class="section-sub">Extensions &amp; emails for clearances</div>
          </div>

          <div class="filter-pills" id="helpdeskFilters">
            <button class="filter-pill active" data-cat="all" onclick="setHelpdeskFilter('all')">All</button>
            <button class="filter-pill" data-cat="hr" onclick="setHelpdeskFilter('hr')">HR &amp; ID</button>
            <button class="filter-pill" data-cat="safety" onclick="setHelpdeskFilter('safety')">Safety &amp; Gate</button>
            <button class="filter-pill" data-cat="it" onclick="setHelpdeskFilter('it')">IT &amp; myJSW</button>
            <button class="filter-pill" data-cat="township" onclick="setHelpdeskFilter('township')">Township</button>
          </div>

          <div id="helpdeskList" style="display:flex;flex-direction:column;gap:7px;"></div>
        </div>

        <div class="report-card">
          <div>
            <div class="pack-title">Need help or spot an issue?</div>
            <div class="pack-sub">Report once; we’ll route it to the right team</div>
          </div>
          <button class="btn-soft" onclick="openReportModal()">Report</button>
        </div>
      </section>
    </main>

    <nav class="bottom-nav" aria-label="Primary Navigation">
      <button id="nav-checklist" class="nav-item active" onclick="switchTab('checklist')">
        <span class="nav-icon-pill">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 11l3 3L22 4"></path>
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
          </svg>
        </span>
        <span>Checklist</span>
      </button>

      <button id="nav-site" class="nav-item" onclick="switchTab('site')">
        <span class="nav-icon-pill">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
        </span>
        <span>Maps &amp; Township</span>
      </button>

      <button id="nav-helpdesk" class="nav-item" onclick="switchTab('helpdesk')">
        <span class="nav-icon-pill">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 18v-6a9 9 0 0 1 18 0v6"></path>
            <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path>
          </svg>
        </span>
        <span>Help &amp; FAQs</span>
      </button>
    </nav>

    <!-- ==================== OVERLAY: SOS EMERGENCY SHEET ==================== -->
    <div id="sosOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('sosOverlay')">
      <div class="sheet-box">
        <div class="sheet-handle"></div>
        <div class="overlay-head">
          <div>
            <h3 class="section-title" style="color:var(--crimson);font-size:14px;">TNGL Emergency SOS</h3>
            <div class="section-sub">24×7 plant &amp; township lines</div>
          </div>
          <button class="close-btn" onclick="closeOverlay('sosOverlay')">✕</button>
        </div>

        <div class="sos-item">
          <div>
            <div class="pack-title">Emergency Control Room</div>
            <div class="pack-sub">Fire, medical &amp; hazard · Ext. 2222</div>
          </div>
          <a class="sos-call-btn" href="tel:+918395252222">Call 2222</a>
        </div>

        <div class="sos-item">
          <div>
            <div class="pack-title">Occupational Health Center (OHC)</div>
            <div class="pack-sub">Ambulance &amp; plant medical · Ext. 2300</div>
          </div>
          <a class="sos-call-btn" href="tel:+918395252300">Call 2300</a>
        </div>

        <div class="sos-item">
          <div>
            <div class="pack-title">Main Gate 1 Security</div>
            <div class="pack-sub">Gate pass &amp; entry help · Ext. 2101</div>
          </div>
          <a class="sos-call-btn" href="tel:+918395252101">Call 2101</a>
        </div>
      </div>
    </div>

    <!-- ==================== OVERLAY: PHONE HR REMINDERS INBOX ==================== -->
    <div id="notifOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('notifOverlay')">
      <div class="modal-box" style="max-width:400px;">
        <div class="overlay-head">
          <div>
            <h3 class="section-title" style="font-size:14px;">Reminders</h3>
            <div id="notifModalSub" style="font-size:10.5px;color:#64748B;">From Site HR</div>
          </div>
          <button class="close-btn" onclick="closeOverlay('notifOverlay')">✕</button>
        </div>
        <div id="notifModalBody"></div>
      </div>
    </div>

    <!-- ==================== OVERLAY: REPORT OUTDATED INFO ==================== -->
    <div id="reportOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('reportOverlay')">
      <div class="modal-box" style="max-width:400px;">
        <div class="overlay-head">
          <div>
            <h3 class="section-title" style="font-size:14px;">Report a help or site issue</h3>
            <div id="reportRoutingHint" style="font-size:10.5px;color:#64748B;">Site issues go directly to the responsible team</div>
          </div>
          <button class="close-btn" onclick="closeOverlay('reportOverlay')">✕</button>
        </div>
        <form onsubmit="submitReport(event)">
          <div class="field-group">
            <label class="field-label" for="reportCategory">Category</label>
            <select id="reportCategory" class="field-select" onchange="updateReportRouting(); renderQuickCheckMatches()">
              <option value="Township Facility">Township Facility</option>
              <option value="Shuttle Timing">Shuttle Timing / Route</option>
              <option value="Gate Pass & Security">Gate Pass &amp; Security</option>
              <option value="Safety / OHC & PPE">Safety / OHC &amp; PPE</option>
              <option value="HR & Onboarding Docs">HR &amp; Onboarding Docs</option>
              <option value="IT & Access">IT &amp; Access</option>
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="reportDetails">Details</label>
            <textarea id="reportDetails" class="field-textarea" placeholder="e.g., 7:45 AM bus from Sector 2 now leaves at 7:40 AM" oninput="renderQuickCheckMatches()" required></textarea>
          </div>
          <div id="quickCheckMatches" role="region" aria-label="Quick-Check Matches" style="display:none;"></div>
          <button type="submit" class="btn-primary" style="width:100%;">Submit Issue</button>
        </form>
      </div>
    </div>

    <div id="toastBanner" class="toast-banner" role="status" aria-live="polite"></div>
  </div>

  <!-- ==================== 2. HR MICROSOFT TEAMS COMMAND CENTER ==================== -->
  <div class="teams-shell auth-locked" role="region" aria-label="HR Microsoft Teams Command Center">
    <div class="teams-topbar">
      <div class="teams-brand">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
          <path d="M19.5 6.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM22 8h-5.5a1.5 1.5 0 0 0-1.5 1.5V15a4 4 0 0 0 7 2.65V8ZM13.5 7.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM16 9H5.5A1.5 1.5 0 0 0 4 10.5V16a6 6 0 0 0 12 0V9Z" />
        </svg>
        <span>Teams · JSW TNGL HR</span>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <div id="hrAppsScriptStatusBadge" class="teams-badge-pill" title="Apps Script backend connection status">
          <span style="width:7px;height:7px;border-radius:50%;background:#4ADE80;display:inline-block;"></span>
          <span>Apps Script: Connected</span>
        </div>
        <div class="teams-badge-pill">
          <span style="width:7px;height:7px;border-radius:50%;background:#4ADE80;display:inline-block;"></span>
          <span>Live</span>
        </div>
        <button id="hrLockBtn" type="button" class="teams-btn-secondary" style="height:24px;padding:0 8px;font-size:10px;" onclick="lockHrSession()">Lock HR</button>
      </div>
    </div>

    <div id="hrAuthGate" class="auth-gate-overlay open" role="dialog" aria-modal="true" aria-labelledby="hrAuthTitle">
      <form class="auth-gate-card" onsubmit="submitHrLogin(event)">
        <div class="auth-gate-badge">JSW TNGL · HR &amp; Ops</div>
        <h2 id="hrAuthTitle" class="auth-gate-title">HR &amp; Ops Passcode Gate</h2>
        <div class="auth-isolation-notice">Standalone HR &amp; Ops portal passcode — strictly isolated from Darwinbox and myJSW.</div>
        <div class="field-group">
          <label class="field-label" for="hrLoginPasscode">HR &amp; Ops Passcode</label>
          <input id="hrLoginPasscode" class="field-input" type="password" inputmode="numeric" maxlength="12" placeholder="Enter HR passcode" required />
        </div>
        <div id="hrLoginError" class="auth-error-msg" style="display:none;"></div>
        <button type="submit" class="teams-btn-primary" style="width:100%;justify-content:center;">Unlock HR Portal</button>
      </form>
    </div>

    <div class="teams-body">
      <aside class="teams-rail" aria-hidden="true">
        <div class="teams-rail-item">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path></svg>
          <span>Alerts</span>
        </div>
        <div class="teams-rail-item active">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
          <span>Teams</span>
        </div>
        <div class="teams-rail-item">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
          <span>Flows</span>
        </div>
      </aside>

      <div class="teams-main">
        <div class="teams-channel-header">
          <div class="teams-channel-top">
            <div class="teams-channel-name">
              <div class="teams-avatar">TN</div>
              <div>
                <div style="font-size:13.5px;font-weight:700;color:#0F172A;"># Site-Onboarding-TNGL</div>
                <div style="font-size:10.5px;color:#64748B;">Vijayanagar Site HR · Candidate Journey &amp; Operations</div>
              </div>
            </div>
            <div class="teams-channel-actions">
              <button class="teams-btn-secondary" onclick="run8amGateRoster()">8:00 AM Roster</button>
              <button class="teams-btn-secondary" onclick="openNudgeAuditModal()">6:00 PM Nudge</button>
            </div>
          </div>

          <div class="teams-tabs" role="tablist">
            <button id="tTabTracker" class="teams-tab active" onclick="switchTeamsTab('tracker')">
              <span>Tracker</span>
              <span id="trackerCountPill" class="badge badge-teams"></span>
            </button>
            <button id="tTabAlerts" class="teams-tab" onclick="switchTeamsTab('alerts')">
              <span>Alerts</span>
              <span id="alertCountPill" class="badge badge-crimson"></span>
            </button>
            <button id="tTabComplaints" class="teams-tab" onclick="switchTeamsTab('complaints')">
              <span>Complaints</span>
              <span id="complaintCountPill" class="badge badge-crimson"></span>
            </button>
            <button id="tTabMaster" class="teams-tab" onclick="switchTeamsTab('master')">
              <span>Site Info</span>
            </button>
          </div>
        </div>

        <div id="teamsContentArea" class="teams-content"></div>
      </div>
    </div>

<div id="reportReplyOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('reportReplyOverlay')">
  <div class="modal-box" style="max-width:400px;">
    <div class="overlay-head">
      <div>
        <h3 class="section-title" style="font-size:14px;">Reply to Report</h3>
        <div id="reportReplyContext" style="font-size:10.5px;color:#64748B;"></div>
      </div>
      <button class="close-btn" onclick="closeOverlay('reportReplyOverlay')">✕</button>
    </div>
    <form onsubmit="sendPersonalReportReply(event)">
      <input id="reportReplyAlertId" type="hidden" />
      <div class="field-group">
        <label class="field-label" for="reportReplyText">Personal reply</label>
        <textarea id="reportReplyText" class="field-textarea" placeholder="Write a reply for this candidate..." required></textarea>
      </div>
      <button type="submit" class="btn-primary" style="width:100%;">Send reply</button>
    </form>
  </div>
</div>

<div id="dailyDigestFallbackOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('dailyDigestFallbackOverlay')">
  <div class="modal-box" style="max-width:560px;">
    <div class="overlay-head">
      <div>
        <h3 class="section-title" style="font-size:14px;">Copy Daily HR Digest</h3>
        <div style="font-size:10.5px;color:#64748B;">Clipboard access was unavailable. Copy the selected text manually.</div>
      </div>
      <button class="close-btn" onclick="closeOverlay('dailyDigestFallbackOverlay')">✕</button>
    </div>
    <textarea id="dailyDigestFallbackText" class="field-textarea" readonly style="min-height:220px;font-family:monospace;font-size:10.5px;"></textarea>
    <div style="display:flex;gap:6px;margin-top:8px;">
      <button class="btn-primary" style="flex:1;" onclick="selectDailyHrDigestText()">Select All</button>
      <button class="btn-outline" style="flex:1;" onclick="closeOverlay('dailyDigestFallbackOverlay')">Close</button>
    </div>
  </div>
</div>

<!-- ==================== OVERLAY: MANAGE / IMPORT JOINEES ==================== -->
<div id="addJoineeOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('addJoineeOverlay')">
  <div class="modal-box" style="max-width:480px;">
    <div class="overlay-head">
      <div>
        <h3 class="section-title" style="font-size:14px;">Manage / Import Roster</h3>
        <div style="font-size:10.5px;color:#64748B;">Edit, remove, or import candidates</div>
      </div>
      <button class="close-btn" onclick="closeOverlay('addJoineeOverlay')">✕</button>
    </div>

    <div style="margin-bottom:12px;">
      <div class="field-label" style="margin-bottom:5px;">Active Roster</div>
      <div id="manageRosterList" style="display:flex;flex-direction:column;gap:6px;max-height:175px;overflow-y:auto;padding-right:2px;"></div>
    </div>

    <form onsubmit="addNewJoineeFromTeams(event)" style="padding:10px 0;border-top:1px solid #E2E8F0;border-bottom:1px solid #E2E8F0;margin-bottom:10px;">
      <div class="field-label" style="color:var(--teams);margin-bottom:6px;">+ Add Candidate</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <div class="field-group" style="margin-bottom:6px;">
          <label class="field-label" for="newJoineeName">Full Name</label>
          <input id="newJoineeName" class="field-input" type="text" placeholder="e.g., Ananya Sharma" required />
        </div>
        <div class="field-group" style="margin-bottom:6px;">
          <label class="field-label" for="newJoineeEmail">Email</label>
          <input id="newJoineeEmail" class="field-input" type="email" placeholder="ananya@jsw.in" required />
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <div class="field-group">
          <label class="field-label" for="newJoineeRole">Role</label>
          <select id="newJoineeRole" class="field-select">
            <option value="new_joinee">New Joinee</option>
            <option value="intern">Intern</option>
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="newJoineeDoj">DOJ</label>
          <input id="newJoineeDoj" class="field-input" type="text" value="03 Dec 2026" placeholder="DD MMM YYYY" required />
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <div class="field-group">
          <label class="field-label" for="newJoineeDepartment">Department</label>
          <input id="newJoineeDepartment" class="field-input" type="text" placeholder="e.g., Operations" />
        </div>
        <div class="field-group">
          <label class="field-label" for="newJoineeIntakeSource">Intake source</label>
          <select id="newJoineeIntakeSource" class="field-select">
            <option>Campus</option><option>Portal</option><option>Referral</option><option>Vendor</option>
          </select>
        </div>
      </div>
      <label class="field-label intake-check" style="margin:6px 0 10px;"><input id="newJoineeBgvVerified" type="checkbox" /> BGV Verified (Send Portal Credentials Email)</label>
      <button type="submit" class="teams-btn-primary" style="width:100%;justify-content:center;">Add &amp; Save Candidate</button>
    </form>

    <div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
        <label class="field-label" for="bulkExcelInput" style="margin-bottom:0;">Batch Import (Name, Email, Role, DOJ)</label>
        <button type="button" class="teams-btn-secondary" style="height:22px;font-size:10px;padding:0 8px;" onclick="downloadImportTemplateCsv()">↓ Download Template</button>
      </div>
      <textarea id="bulkExcelInput" class="field-textarea" style="min-height:58px;" placeholder="Vikram Rao, vikram.rao@jsw.in, new_joinee, 03 Dec 2026"></textarea>
      <button type="button" class="teams-btn-secondary" style="width:100%;justify-content:center;margin-top:6px;" onclick="importBulkExcel()">Import Batch</button>
    </div>
  </div>
</div>

<!-- ==================== OVERLAY: EDIT SINGLE CANDIDATE ==================== -->
<div id="editCandidateOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('editCandidateOverlay')">
  <div class="modal-box" style="max-width:410px;">
    <div class="overlay-head">
      <div>
        <h3 class="section-title" style="font-size:14px;">Edit Candidate</h3>
        <div id="editCandidateSub" style="font-size:10.5px;color:#64748B;">Update details or QR</div>
      </div>
      <button class="close-btn" onclick="closeOverlay('editCandidateOverlay')">✕</button>
    </div>
    <form onsubmit="saveEditedCandidate(event)">
      <input type="hidden" id="editCandId" />
      <div class="field-group">
        <label class="field-label" for="editCandName">Full Name</label>
        <input id="editCandName" class="field-input" type="text" required />
      </div>
      <div class="field-group">
        <label class="field-label" for="editCandEmail">Email</label>
        <input id="editCandEmail" class="field-input" type="email" required />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <div class="field-group">
          <label class="field-label" for="editCandRole">Role</label>
          <select id="editCandRole" class="field-select">
            <option value="new_joinee">New Joinee</option>
            <option value="intern">Intern</option>
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="editCandDoj">DOJ</label>
          <input id="editCandDoj" class="field-input" type="text" required />
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <div class="field-group">
          <label class="field-label" for="editCandDepartment">Department</label>
          <input id="editCandDepartment" class="field-input" type="text" />
        </div>
        <div class="field-group">
          <label class="field-label" for="editCandIntakeSource">Intake source</label>
          <select id="editCandIntakeSource" class="field-select">
            <option>Campus</option><option>Portal</option><option>Referral</option><option>Vendor</option>
          </select>
        </div>
      </div>
      <div class="btn-row" style="margin-bottom:8px;">
        <button type="button" class="btn-soft" onclick="openQrFromEdit()">View QR</button>
        <button type="button" class="btn-danger-soft" onclick="deleteCandidateFromEdit()">Remove</button>
      </div>
      <button type="submit" class="teams-btn-primary" style="width:100%;justify-content:center;">Save</button>
    </form>
  </div>
</div>

<!-- ==================== OVERLAY: CANDIDATE DETAILS ==================== -->
<div id="candidateDetailsOverlay" class="overlay slide-over" onclick="if(event.target===this) closeOverlay('candidateDetailsOverlay')">
  <div class="modal-box slide-over-panel" role="dialog" aria-modal="true" aria-labelledby="candidateDetailsTitle">
    <div class="overlay-head">
      <div>
        <h3 id="candidateDetailsTitle" class="section-title" style="font-size:14px;">Candidate Details</h3>
        <div id="candidateDetailsSub" style="font-size:10.5px;color:#64748B;"></div>
      </div>
      <button class="close-btn" onclick="closeOverlay('candidateDetailsOverlay')">✕</button>
    </div>
    <div id="candidateDetailsContent"></div>
    <div class="btn-row" style="margin-top:12px;">
      <button id="candidateDetailsOpenApp" type="button" class="teams-btn-secondary">Open Candidate View</button>
      <button id="candidateDetailsEdit" type="button" class="teams-btn-primary">Edit</button>
    </div>
  </div>
</div>

<!-- ==================== OVERLAY: 6:00 PM AUTO-NUDGE AUDIT ==================== -->
<div id="nudgeAuditOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('nudgeAuditOverlay')">
  <div class="modal-box" style="max-width:480px;">
    <div class="overlay-head">
      <div>
        <h3 class="section-title" style="font-size:14px;">6:00 PM Overdue Nudge</h3>
        <div style="font-size:10.5px;color:#64748B;">Checks joining dates vs. completed steps</div>
      </div>
      <button class="close-btn" onclick="closeOverlay('nudgeAuditOverlay')">✕</button>
    </div>
    <div id="nudgeAuditBody"></div>
  </div>
</div>

<!-- ==================== OVERLAY: TOP BOTTLENECK RESOLVER ==================== -->
<div id="bottleneckOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('bottleneckOverlay')">
  <div class="modal-box" style="max-width:470px;">
    <div class="overlay-head">
      <div>
        <h3 class="section-title" style="font-size:14px;">Top Bottleneck</h3>
        <div style="font-size:10.5px;color:#64748B;">Quick actions for stuck candidates</div>
      </div>
      <button class="close-btn" onclick="closeOverlay('bottleneckOverlay')">✕</button>
    </div>
    <div id="bottleneckModalBody"></div>
  </div>
</div>

<!-- ==================== OVERLAY: ADD / EDIT FAQ MODAL ==================== -->
<div id="faqEditorOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('faqEditorOverlay')">
  <div class="modal-box" style="max-width:440px;">
    <div class="overlay-head">
      <div>
        <h3 id="faqModalTitle" class="section-title" style="font-size:14px;">Add FAQ</h3>
        <div style="font-size:10.5px;color:#64748B;">Updates the selected portal</div>
      </div>
      <button class="close-btn" onclick="closeOverlay('faqEditorOverlay')">✕</button>
    </div>
    <form onsubmit="saveFaqFromModal(event)">
      <input type="hidden" id="editFaqId" />
      <input type="hidden" id="editFaqOriginalRole" />
      <div class="field-group">
        <label class="field-label" for="modalFaqTargetRole">Portal</label>
        <select id="modalFaqTargetRole" class="field-select">
          <option value="new_joinee">New Joinees</option>
          <option value="intern">Interns</option>
          <option value="both">Both</option>
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="modalFaqQuestion">Question</label>
        <input id="modalFaqQuestion" class="field-input" type="text" placeholder="e.g., How do I get a shuttle pass?" required />
      </div>
      <div class="field-group">
        <label class="field-label" for="modalFaqAnswer">Answer</label>
        <textarea id="modalFaqAnswer" class="field-textarea" placeholder="Write a clear answer..." required></textarea>
      </div>
      <button type="submit" class="teams-btn-primary" style="width:100%;justify-content:center;">Save FAQ</button>
    </form>
  </div>
</div>

<!-- ==================== OVERLAY: CONNECT GOOGLE SHEETS BACKEND ==================== -->
<div id="sheetConnectOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('sheetConnectOverlay')">
  <div class="modal-box" style="max-width:440px;">
    <div class="overlay-head">
      <div>
        <h3 class="section-title" style="font-size:14px;">Connect Google Sheet</h3>
        <div style="font-size:10.5px;color:#64748B;">Paste Apps Script Web App URL</div>
      </div>
      <button class="close-btn" onclick="closeOverlay('sheetConnectOverlay')">✕</button>
    </div>
    <form onsubmit="saveGoogleSheetUrl(event)">
      <div class="field-group">
        <label class="field-label" for="sheetWebAppInput">Web App URL</label>
        <input id="sheetWebAppInput" class="field-input" type="url" placeholder="https://script.google.com/macros/s/...../exec" required />
      </div>
      <label style="display:flex;align-items:flex-start;gap:7px;margin:0 0 8px;font-size:10.5px;color:#334155;line-height:1.4;">
        <input id="sheetEmailDryRunInput" type="checkbox" style="margin-top:2px;" />
        <span><strong>Email dry-run</strong> · suppress welcome and nudge emails; roster, alerts, and report updates still sync.</span>
      </label>
      <div id="sheetEmailDeliveryStatus" role="status" aria-live="polite" style="font-size:10.5px;color:#475569;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:8px 10px;margin-bottom:10px;line-height:1.45;">
        Email request status: unconfirmed.
      </div>
      <div class="btn-row">
        <button type="button" class="btn-outline" onclick="disconnectGoogleSheet()">Disconnect</button>
        <button type="submit" class="teams-btn-primary" style="justify-content:center;">Save &amp; Sync</button>
      </div>
    </form>
  </div>
</div>

<div id="preOnboardingOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('preOnboardingOverlay')">
  <div class="modal-box" style="max-width:500px;max-height:88vh;overflow-y:auto;">
    <div class="overlay-head">
      <div>
        <h3 class="section-title" style="font-size:14px;">Pre-Onboarding Intake</h3>
        <div id="intakeCandidateName" class="section-sub"></div>
      </div>
      <button class="close-btn" type="button" onclick="closeOverlay('preOnboardingOverlay')">✕</button>
    </div>
    <form onsubmit="submitPreOnboardingIntake(event)">
      <input id="intakeCandidateId" type="hidden" />
      <div class="field-group">
        <label class="field-label" for="intakeSource">Intake source</label>
        <select id="intakeSource" class="field-select">
          <option value="Campus">Campus</option>
          <option value="Portal">Portal</option>
          <option value="Referral">Referral</option>
          <option value="Vendor">Vendor</option>
        </select>
      </div>
      <label class="field-label intake-check"><input id="intakeResignationAccepted" type="checkbox" /> Resignation accepted</label>
      <div class="intake-notice-fields">
        <label class="field-group">Confirmed Last Working Day<input id="intakeLwd" class="field-input" type="date" /></label>
        <label class="field-label intake-check"><input id="intakeBuyout" type="checkbox" /> Notice buyout approved</label>
      </div>
      <label class="field-label intake-check"><input id="intakeRelievingLetter" type="checkbox" /> Relieving letter ready</label>
      <label class="field-label intake-check" style="margin:6px 0;"><input id="intakeBgvVerified" type="checkbox" onchange="var sel=document.getElementById('intakeBgvStatus');if(sel){sel.value=this.checked?'ready':'pending';}" /> BGV Verified (Send Portal Credentials Email)</label>
      <div class="field-group">
        <label class="field-label" for="intakeBgvStatus">Background verification</label>
        <select id="intakeBgvStatus" class="field-select" onchange="var chk=document.getElementById('intakeBgvVerified');if(chk){chk.checked=(this.value==='ready'||this.value==='cleared');}">
          <option value="pending">Pending</option>
          <option value="in_progress">In progress</option>
          <option value="ready">Ready</option>
          <option value="failed">Review required</option>
        </select>
      </div>
      <details class="intake-name-details">
        <summary>Identity name check <span>Names only; no ID numbers or documents</span></summary>
        <div class="intake-name-grid">
          <label class="field-group">Aadhaar name<input id="intakeNameAadhaar" class="field-input" type="text" autocomplete="off" /></label>
          <label class="field-group">PAN name<input id="intakeNamePan" class="field-input" type="text" autocomplete="off" /></label>
          <label class="field-group">Bank account name<input id="intakeNameBank" class="field-input" type="text" autocomplete="off" /></label>
          <label class="field-group">UAN name<input id="intakeNameUan" class="field-input" type="text" autocomplete="off" /></label>
          <label class="field-group">ECR name<input id="intakeNameEcr" class="field-input" type="text" autocomplete="off" /></label>
        </div>
        <div class="field-help">Names are compared in this browser and discarded after checking. Only match results and timestamp are saved.</div>
      </details>
      <section class="document-upload-section" aria-labelledby="uploadedDocumentsTitle">
        <div id="uploadedDocumentsTitle" class="operations-section-title">Documents for HR verification</div>
        <div class="document-upload-controls">
          <label class="field-group">Document type
            <select id="intakeDocumentType" class="field-select">
              <option value="identity_proof">Identity proof</option>
              <option value="pan">PAN</option>
              <option value="bank_proof">Bank proof</option>
              <option value="relieving_letter">Relieving letter</option>
              <option value="education_proof">Education proof</option>
              <option value="medical_fitness">Medical fitness</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label class="field-group">Choose a PDF, JPEG, or PNG (max 5 MB)
            <input id="intakeDocumentFile" class="field-input" type="file" accept="application/pdf,image/jpeg,image/png" />
          </label>
          <button type="button" class="teams-btn-secondary" onclick="uploadPreOnboardingDocument()">Upload document</button>
        </div>
        <div id="intakeUploadedDocuments" class="uploaded-document-list"></div>
      </section>
      <label class="field-label intake-check"><input id="intakeTownshipOptIn" type="checkbox" /> Township quarters needed</label>
      <label class="field-label intake-check"><input id="intakeShuttleOptIn" type="checkbox" /> Shuttle pickup needed</label>
      <button type="submit" class="teams-btn-primary" style="width:100%;justify-content:center;margin-top:8px;">Save intake</button>
    </form>
  </div>
</div>

<div id="complaintCreateOverlay" class="overlay centered" onclick="if(event.target===this) closeOverlay('complaintCreateOverlay')">
  <div class="modal-box" style="max-width:460px;max-height:88vh;overflow-y:auto;">
    <div class="overlay-head">
      <div>
        <h3 class="section-title" style="font-size:14px;">Site Operations Complaint</h3>
        <div class="section-sub">Routes directly to the selected department</div>
      </div>
      <button class="close-btn" type="button" onclick="closeOverlay('complaintCreateOverlay')">✕</button>
    </div>
    <form onsubmit="submitSiteComplaint(event)">
      <div class="field-group">
        <label class="field-label" for="complaintCandidate">Candidate</label>
        <select id="complaintCandidate" class="field-select"></select>
      </div>
      <div class="field-group">
        <label class="field-label" for="complaintDepartment">Route to</label>
        <select id="complaintDepartment" class="field-select">
          <option>Township Maintenance</option><option>Township Estate</option>
          <option>Transport/Fleet</option><option>Security</option><option>HR</option>
        </select>
      </div>
      <div class="intake-name-grid">
        <label class="field-group">Route<input id="complaintRoute" class="field-input" type="text" maxlength="120" placeholder="Bus route or access path" /></label>
        <label class="field-group">Block / location<input id="complaintBlock" class="field-input" type="text" maxlength="120" placeholder="Block or site area" /></label>
      </div>
      <div class="field-group">
        <label class="field-label" for="complaintDetails">Issue details</label>
        <textarea id="complaintDetails" class="field-textarea" maxlength="2000" required placeholder="Describe the issue; avoid including ID numbers or sensitive documents."></textarea>
      </div>
      <div class="field-help">Safety/security reports and reports received 22:00–06:00 local time are fast-tracked.</div>
      <button type="submit" class="teams-btn-primary" style="width:100%;justify-content:center;margin-top:8px;">Submit complaint</button>
    </form>
  </div>
</div>

<div id="hrToastBanner" class="toast-banner hr-toast-banner" role="status" aria-live="polite"></div>
  </div>
</div>`;
