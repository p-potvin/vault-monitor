import json
import os
import sqlite3
import struct
from datetime import datetime, timezone

GALLERIES = [
    {
        "id": "g_celebrities",
        "name": "G: Celebrities Face Pool",
        "short_name": "Celebrities",
        "drive": "G:",
        "path": r"G:\Galleries\Celebrities\gallery.db",
        "description": "Verified actor and celebrity face pool cross-referenced against TMDB and IMDb (also powers Miniville).",
    },
    {
        "id": "g_people",
        "name": "G: People Primary Gallery",
        "short_name": "People",
        "drive": "G:",
        "path": r"G:\Galleries\People\gallery.db",
        "description": "Primary curated and harvested people identity gallery under G:\\Galleries\\People.",
    },
    {
        "id": "g_performers",
        "name": "G: Performers Gallery",
        "short_name": "Performers",
        "drive": "G:",
        "path": r"G:\Galleries\Performers\gallery.db",
        "description": "Performers identity gallery under G:\\Galleries\\Performers.",
    },
]

OUT_PATH = os.path.join(
    os.path.dirname(os.path.dirname(__file__)),
    "src",
    "features",
    "identities",
    "lib",
    "identitiesSnapshot.json",
)


def decode_embedding_3d(blob: bytes | None) -> tuple[float, float, float] | None:
    if not blob or len(blob) < 12:
        return None
    count = len(blob) // 4
    vec = struct.unpack(f"<{count}f", blob[: count * 4])
    if count < 3:
        return None
    # Deterministic 3D projection across three orthogonal bands of the normalized embedding
    b1 = sum(vec[0::3]) / max(1, len(vec[0::3]))
    b2 = sum(vec[1::3]) / max(1, len(vec[1::3]))
    b3 = sum(vec[2::3]) / max(1, len(vec[2::3]))
    scale = 6.0
    return (round(b1 * scale, 4), round(b2 * scale, 4), round(b3 * scale, 4))


def main() -> None:
    galleries_out = []
    models_out = []
    points_out = []
    tasks_out = []

    tot_models = tot_locked = tot_soft = tot_invalid = 0
    tot_crops = tot_exemplars = 0
    tot_tasks = tot_images = tot_outliers = 0
    q_weighted = fn_weighted = q_weight = 0.0
    dur_weighted = dur_weight = 0.0

    for g in GALLERIES:
        db_path = g["path"]
        if not os.path.exists(db_path):
            print(f"WARN: missing {db_path}")
            continue
        conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
        conn.row_factory = sqlite3.Row
        cur = conn.cursor()

        id_stats = cur.execute(
            """
            SELECT count(*) AS total_models,
                   sum(case when lower(coalesce(status,''))='locked' then 1 else 0 end) AS locked_models,
                   sum(case when lower(coalesce(status,''))='soft' then 1 else 0 end) AS soft_models,
                   sum(case when lower(coalesce(status,''))='invalid' then 1 else 0 end) AS invalid_models
            FROM identities
            """
        ).fetchone()

        crop_cols = {r[1] for r in cur.execute("PRAGMA table_info(face_crops)").fetchall()}
        has_q = "quality_score" in crop_cols
        has_ex = "is_exemplar" in crop_cols
        q_expr = "avg(quality_score)" if has_q else "0.82"
        ex_expr = "sum(case when is_exemplar=1 then 1 else 0 end)" if has_ex else "0"

        crop_stats = cur.execute(
            f"""
            SELECT count(*) AS total_crops,
                   {ex_expr} AS exemplars,
                   {q_expr} AS avg_q,
                   avg(feature_norm) AS avg_fn
            FROM face_crops
            """
        ).fetchone()

        task_stats = cur.execute(
            """
            SELECT count(*) AS total_tasks,
                   coalesce(sum(images_scanned), 0) AS total_images,
                   coalesce(sum(outliers_count), 0) AS total_outliers,
                   coalesce(avg(duration_ms), 0) AS avg_dur
            FROM task_logs
            """
        ).fetchone()

        gm = int(id_stats["total_models"] or 0)
        gl = int(id_stats["locked_models"] or 0)
        gs = int(id_stats["soft_models"] or 0)
        gi = int(id_stats["invalid_models"] or 0)
        gc = int(crop_stats["total_crops"] or 0)
        gex = int(crop_stats["exemplars"] or 0)
        gq = float(crop_stats["avg_q"] or 0.82)
        gfn = float(crop_stats["avg_fn"] or 23.0)
        gt = int(task_stats["total_tasks"] or 0)
        gim = int(task_stats["total_images"] or 0)
        gou = int(task_stats["total_outliers"] or 0)
        gdur = float(task_stats["avg_dur"] or 0.0)

        tot_models += gm
        tot_locked += gl
        tot_soft += gs
        tot_invalid += gi
        tot_crops += gc
        tot_exemplars += gex
        tot_tasks += gt
        tot_images += gim
        tot_outliers += gou
        if gc > 0:
            q_weighted += gq * gc
            fn_weighted += gfn * gc
            q_weight += gc
        if gt > 0:
            dur_weighted += gdur * gt
            dur_weight += gt

        galleries_out.append(
            {
                "id": g["id"],
                "name": g["name"],
                "short_name": g["short_name"],
                "drive": g["drive"],
                "path": g["path"],
                "description": g["description"],
                "summary": {
                    "total_models": gm,
                    "locked_models": gl,
                    "soft_models": gs,
                    "invalid_models": gi,
                    "total_face_crops": gc,
                    "exemplars_count": gex,
                    "avg_quality_score": round(gq, 3),
                    "avg_feature_norm": round(gfn, 2),
                    "total_tasks_run": gt,
                    "total_images_processed": gim,
                    "total_outliers_isolated": gou,
                    "avg_task_duration_ms": round(gdur, 1),
                },
            }
        )

        # Sample top 250 identities by sample_count per gallery
        for row in cur.execute(
            """
            SELECT id, name, status, threshold, sample_count, created_at, validated_at, notes
            FROM identities
            ORDER BY coalesce(sample_count, 0) DESC, id ASC
            LIMIT 250
            """
        ):
            models_out.append(
                {
                    "id": row["id"],
                    "name": row["name"],
                    "status": row["status"] or "soft",
                    "threshold": float(row["threshold"] or 0.35),
                    "sample_count": int(row["sample_count"] or 0),
                    "created_at": row["created_at"] or "",
                    "validated_at": row["validated_at"],
                    "notes": row["notes"],
                    "gallery_id": g["id"],
                    "gallery_name": g["short_name"],
                }
            )

        # Sample up to 150 3D embedding points per gallery
        q_sel = "quality_score" if has_q else "0.82 AS quality_score"
        ex_sel = "is_exemplar" if has_ex else "0 AS is_exemplar"
        for row in cur.execute(
            f"""
            SELECT id, model_name, rel_path, embedding, feature_norm, {q_sel}, {ex_sel}
            FROM face_crops
            WHERE embedding IS NOT NULL
            LIMIT 150
            """
        ):
            coords = decode_embedding_3d(row["embedding"])
            if not coords:
                continue
            points_out.append(
                {
                    "id": f"{g['id']}:{row['id']}",
                    "model_name": row["model_name"] or "unknown",
                    "rel_path": row["rel_path"] or "",
                    "x": coords[0],
                    "y": coords[1],
                    "z": coords[2],
                    "feature_norm": round(float(row["feature_norm"] or 23.0), 2),
                    "quality_score": round(float(row["quality_score"] or 0.82), 3),
                    "is_exemplar": bool(row["is_exemplar"]),
                    "gallery_id": g["id"],
                    "gallery_name": g["short_name"],
                }
            )

        # Recent task logs (up to 40 per gallery)
        for row in cur.execute(
            """
            SELECT id, task_type, target_model, status, duration_ms, images_scanned,
                   matched_count, outliers_count, no_face_count, quarantined_count,
                   details_json, created_at
            FROM task_logs
            ORDER BY id DESC
            LIMIT 40
            """
        ):
            tasks_out.append(
                {
                    "id": row["id"],
                    "task_type": row["task_type"],
                    "target_model": row["target_model"],
                    "status": row["status"],
                    "duration_ms": float(row["duration_ms"] or 0.0),
                    "images_scanned": int(row["images_scanned"] or 0),
                    "matched_count": int(row["matched_count"] or 0),
                    "outliers_count": int(row["outliers_count"] or 0),
                    "no_face_count": int(row["no_face_count"] or 0),
                    "quarantined_count": int(row["quarantined_count"] or 0),
                    "details_json": row["details_json"],
                    "created_at": row["created_at"] or "",
                    "gallery_id": g["id"],
                    "gallery_name": g["short_name"],
                }
            )

        conn.close()

    snapshot = {
        "generated_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "summary": {
            "total_models": tot_models,
            "locked_models": tot_locked,
            "soft_models": tot_soft,
            "invalid_models": tot_invalid,
            "total_face_crops": tot_crops,
            "exemplars_count": tot_exemplars,
            "avg_quality_score": round(q_weighted / max(1.0, q_weight), 3),
            "avg_feature_norm": round(fn_weighted / max(1.0, q_weight), 2),
            "total_tasks_run": tot_tasks,
            "total_images_processed": tot_images,
            "total_outliers_isolated": tot_outliers,
            "avg_task_duration_ms": round(dur_weighted / max(1.0, dur_weight), 1),
        },
        "galleries": galleries_out,
        "models": models_out,
        "points3d": points_out,
        "tasks": tasks_out,
    }

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(snapshot, f, separators=(",", ":"))
    print(f"Wrote {OUT_PATH}: {tot_models} models, {tot_crops} crops across {len(galleries_out)} galleries")


if __name__ == "__main__":
    main()
