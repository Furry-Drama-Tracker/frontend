import { z } from 'zod'

// Final guard at the API boundary. `data` is passed through untouched from the
// uploaded JSON file; the backend owns backup-shape validation and error codes.
export const backupImportPayloadSchema = z.object({
  data: z.unknown(),
  overwrite: z.boolean(),
})
