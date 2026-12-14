import { pool } from "../../db";
import { emitAlertCreated, emitAlertResolved } from "../../socket/emitter";
import { isServerInMaintenance } from "../maintenance.service";


export async function getServerUserId(serverId:string): Promise<string> {

    const result = await pool.query(
        `SELECT user_id FROM servers WHERE id=$1`, [serverId]
    );

    const userId = result.rows[0]?.user_id;

    if(!userId){
        throw new Error(
            `User not found for Server in alert-helper ${serverId}`
        )
    }

    return userId;
}



export async function getActiveAlert(serverId:string, alertType: string, serviceName?: string) {

    const result = await pool.query(
        `SELECT id FROM alerts WHERE server_id=$1
         AND alert_type=$2
         AND status = 'active'
         AND (
            service_name = $3
            OR ($3 IS NULL AND service_name IS NULL)
         )
         LIMIT 1
        `, [serverId, alertType, serviceName ?? null]
    );

    return result.rows[0] ?? null;

}



export async function createAlert({serverId, userId, alertType, severity, message, serviceName}:{
    serverId: string;
    userId: string;
    alertType: string;
    severity: string;
    message: string;
    serviceName?: string;
  }){


    if (await isServerInMaintenance(serverId)) {
        return null;
    }


    const client = await pool.connect();

    try{
      await client.query("BEGIN");

      const alertResult = await pool.query(
          `INSERT INTO alerts (server_id, alert_type, service_name, severity, message, status)
          VALUES ($1, $2, $3, $4, $5, 'active') RETURNING *
          `, [serverId, alertType, serviceName ?? null, severity, message]
      );

      const alert = alertResult.rows[0];


      const payload = {
          alert_id: alert.id,
          server_id: serverId,
          alert_type: alertType,
          severity,
          message,
          service_name: serviceName ?? null,
          triggered_at: alert.triggered_at,
      };


      //creating notification outbox event
      await client.query(
        `INSERT INTO notification_outbox (
          event_type,
          alert_id,
          user_id,
          payload
        )
          VALUES ($1, $2, $3, $4)
        `, [
          "ALERT_CREATED",
          alert.id,
          userId,
          JSON.stringify(payload)
        ]
      );

      await client.query("COMMIT");


      emitAlertCreated(alert, userId);

      return alert;

    } catch(error){
      await client.query("ROLLBACK");

      const dbError = error as {
        code?: string;
        constraint?: string;
      };

      if(dbError.code === "23505" && (
        dbError.constraint ==="unique_active_server_alert" ||
         dbError.constraint === "unique_active_service_alert"
      )) {
        return null;
      }

      throw error;

    } finally{

      client.release();

    }


}




export async function resolveAlert({
  alertId,
  userId,
  reason,
}: {
  alertId: number;
  userId: string;
  reason?: string;
}) {

  const client = await pool.connect();

  try{
    await client.query("BEGIN");

    const result = await pool.query(
      `
      UPDATE alerts
      SET
        status = 'resolved',
        resolved_at = NOW(),
        resolution_reason = $2
      WHERE id = $1
        AND status = 'active'
      RETURNING *
      `,
      [alertId, reason ?? null]
    );

    const alert = result.rows[0];

    if(!alert){
      await client.query("COMMIT");
      return null;
    }

    const payload = {
      alert_id: alert.id,
      server_id: alert.server_id,
      alert_type: alert.alert_type,
      severity: alert.severity,
      message: alert.message,
      service_name: alert.service_name,
      resolution_reason: alert.resolution_reason,
      triggered_at: alert.triggered_at,
      resolved_at: alert.resolved_at,
    }


    await client.query(
      `INSERT INTO notification_outbox
          (event_type, alert_id, user_id, payload)
       VALUES ($1, $2, $3, $4)`,
      [
          "ALERT_RESOLVED",
          alert.id,
          userId,
          JSON.stringify(payload),
      ]
    );

    await client.query("COMMIT");

    emitAlertResolved(alert, userId);

    return alert;


  } catch(error){
    await client.query("ROLLBACK");
    throw error;

  } finally{
    client.release();
  }
}
