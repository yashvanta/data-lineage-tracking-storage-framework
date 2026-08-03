// backend/middleware/audit.js
const { db } = require('../db/pool');

const writeAudit = async ({ entityType, entityId, action, changedBy, oldValues, newValues, ipAddress, notes }) => {
  try {
    await db(
      `INSERT INTO audit_log (entity_type, entity_id, action, changed_by, old_values, new_values, ip_address, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [entityType, entityId, action,
       changedBy  || 'system',
       oldValues  ? JSON.stringify(oldValues) : null,
       newValues  ? JSON.stringify(newValues) : null,
       ipAddress  || null,
       notes      || null]
    );
  } catch (err) {
    console.error('[AUDIT ERROR]', err.message);
  }
};

module.exports = { writeAudit };