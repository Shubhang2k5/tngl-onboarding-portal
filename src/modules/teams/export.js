function getFilteredTeamsJoinees() {
  return TNGLDomain.filterCandidates(joinees, {
    role: teamsRoleFilter,
    status: teamsFilter,
    department: teamsOwnerFilter,
    search: teamsSearch
  }, SITE_DATA);
}

function getFilteredTeamsCsv() {
  return TNGLDomain.buildCandidateCsv(getFilteredTeamsJoinees(), SITE_DATA);
}

function copyFilteredTeamsCsv() {
  if (!getFilteredTeamsJoinees().length) {
    showToast('No filtered candidates to copy');
    return;
  }
  copyText(getFilteredTeamsCsv(), 'Filtered candidates copied');
}

function downloadFilteredTeamsCsv() {
  if (!getFilteredTeamsJoinees().length) {
    showToast('No filtered candidates to download');
    return;
  }
  const blob = new Blob(['\uFEFF', getFilteredTeamsCsv()], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'TNGL_Filtered_Candidates.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Filtered candidates CSV downloaded');
}
