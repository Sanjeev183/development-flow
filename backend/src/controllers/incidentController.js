const incidentService = require('../services/incidentService');
const activityService = require('../services/activityService');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/response');

const create = asyncHandler(async (req, res) => {
  const incident = await incidentService.createIncident(req.body, req.user);
  return success(res, { incident }, 'Incident created', 201);
});

const list = asyncHandler(async (req, res) => {
  const incidents = await incidentService.listIncidents(req.query);
  return success(res, { incidents }, 'Incidents retrieved');
});

const getById = asyncHandler(async (req, res) => {
  const incident = await incidentService.getIncidentById(req.params.id);
  return success(res, { incident }, 'Incident retrieved');
});

const update = asyncHandler(async (req, res) => {
  const incident = await incidentService.updateIncident(req.params.id, req.body, req.user);
  return success(res, { incident }, 'Incident updated');
});

const remove = asyncHandler(async (req, res) => {
  await incidentService.deleteIncident(req.params.id, req.user);
  return success(res, null, 'Incident deleted');
});

const addComment = asyncHandler(async (req, res) => {
  const comment = await incidentService.addComment(req.params.id, req.body.body, req.user);
  return success(res, { comment }, 'Comment added', 201);
});

const listComments = asyncHandler(async (req, res) => {
  const comments = await incidentService.listComments(req.params.id);
  return success(res, { comments }, 'Comments retrieved');
});

const listActivity = asyncHandler(async (req, res) => {
  await incidentService.getIncidentById(req.params.id);
  const activity = await activityService.getIncidentActivity(req.params.id);
  return success(res, { activity }, 'Activity retrieved');
});

module.exports = {
  create,
  list,
  getById,
  update,
  remove,
  addComment,
  listComments,
  listActivity,
};
