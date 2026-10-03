import { stpe } from '../stpe/stpeEngine.js';

export function getStpeStatus(req, res) {
  return res.json({
    success: true,
    enabled: stpe.enabled,
    config: stpe.getConfig(),
  });
}

export function enableStpe(req, res) {
  const status = stpe.setEnabled(true);
  return res.json({
    success: true,
    message: 'STPE Protection Enabled',
    enabled: status,
  });
}

export function disableStpe(req, res) {
  const status = stpe.setEnabled(false);
  return res.json({
    success: true,
    message: 'STPE Protection Disabled (Warning: System vulnerable to flooding)',
    enabled: status,
  });
}

export function updateStpeConfig(req, res) {
  try {
    const updated = stpe.updateConfig(req.body);
    return res.json({
      success: true,
      message: 'STPE configuration updated',
      config: updated,
    });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
}

export function getMetrics(req, res) {
  return res.json({
    success: true,
    metrics: stpe.getMetrics(),
  });
}

export function getSecurityLogs(req, res) {
  const limit = parseInt(req.query.limit, 10) || 100;
  return res.json({
    success: true,
    logs: stpe.getLogs(limit),
  });
}

export function resetMetrics(req, res) {
  const resetData = stpe.resetMetrics();
  return res.json({
    success: true,
    message: 'Metrics and security logs reset successfully',
    metrics: resetData,
  });
}
