import { Router, Request, Response } from "express";
import { requireAuth } from "../auth/guards/jwt.guard.js";
import { asyncHandler } from "../../shared/middleware.js";
import { ok } from "../../shared/response.js";
import { orthancService } from "./orthanc.service.js";

const router = Router();

/**
 * GET /api/v1/studies/:studyId/orthanc-mapping
 *
 * Exposes the Orthanc study ID that was recorded when the DICOM instance
 * was pushed. The frontend needs this to ask Orthanc for the full instance list.
 */
router.get(
  "/:studyId/orthanc-mapping",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const mapping = await orthancService.getOrthancMapping(studyId, user.userId, user.role);
    ok(res, mapping);
  }),
);

/**
 * GET /api/v1/studies/:studyId/series
 *
 * Returns every DICOM series that belongs to the SHealth study.
 */
router.get(
  "/:studyId/series",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const series = await orthancService.getSeriesForStudy(studyId, user.userId, user.role);
    ok(res, series);
  }),
);

/**
 * GET /api/v1/studies/:studyId/series/:seriesId/instances
 *
 * Returns every DICOM instance that belongs to a specific series within the SHealth study.
 */
router.get(
  "/:studyId/series/:seriesId/instances",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const seriesId = Array.isArray(req.params.seriesId) ? req.params.seriesId[0] : req.params.seriesId;
    const instances = await orthancService.getInstancesForSeries(studyId, seriesId, user.userId, user.role);
    ok(res, instances);
  }),
);

/**
 * GET /api/v1/studies/:studyId/instances
 *
 * Returns every DICOM instance that belongs to the SHealth study.
 * The backend translates the SHealth studyId to an Orthanc studyId, then proxies
 * Orthanc's /studies/{orthancStudyId}/instances endpoint.
 */
router.get(
  "/:studyId/instances",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const instances = await orthancService.getInstancesForStudy(studyId, user.userId, user.role);
    ok(res, instances);
  }),
);

/**
 * GET /api/v1/studies/:studyId/instances/:instanceId/preview
 *
 * Proxies a single Orthanc instance preview image. This avoids CORS and keeps
 * Orthanc credentials server-side.
 */
router.get(
  "/:studyId/instances/:instanceId/preview",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const instanceId = Array.isArray(req.params.instanceId) ? req.params.instanceId[0] : req.params.instanceId;
    const quality = req.query.quality ? String(req.query.quality) : "80";
    const size = req.query.size ? String(req.query.size) : "256";

    const preview = await orthancService.getInstancePreview(studyId, user.userId, user.role, instanceId, {
      quality,
      size,
    });

    res.status(200).set({
      "Content-Type": preview.contentType,
      "Cache-Control": "private, max-age=3600, immutable",
    });
    res.end(Buffer.from(preview.buffer));
  }),
);

export default router;
