import { useEffect, useState } from "react";
import { templates } from "../templates";
import { useEditor } from "../store/editor";
import { useClock } from "../engine/clock";
import { makeLayer, parseProject, type Project } from "../model/project";
import { Modal, SelectField } from "./fields";
import { Icon } from "./Icon";
export function TemplatePicker({ onClose }: { onClose: () => void }) {
  const [ratio, setRatio] = useState<Project["canvas"]["aspect"]>("4:5"),
    [drop, setDrop] = useState(false),
    [error, setError] = useState("");
  const load = (i: number) => {
    useEditor.getState().load(templates[i].create());
    useClock.getState().scrub(0);
    useClock.getState().play();
    onClose();
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (["INPUT", "SELECT"].includes((e.target as HTMLElement).tagName))
        return;
      if (["1", "2", "3"].includes(e.key)) {
        e.preventDefault();
        load(Number(e.key) - 1);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <Modal title="Start with a template" onClose={onClose} wide>
      <div
        className={`template-picker ${drop ? "dropping" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrop(true);
        }}
        onDragLeave={() => setDrop(false)}
        onDrop={async (e) => {
          e.preventDefault();
          setDrop(false);
          const f = e.dataTransfer.files[0];
          if (f)
            try {
              useEditor.getState().load(parseProject(await f.text()));
              onClose();
            } catch (err) {
              setError(String(err));
            }
        }}
      >
        <p className="picker-intro">Build in layers. Move in loops.</p>
        <p className="subtle">
          Choose a starting point. Everything is editable.
        </p>
        <div className="template-grid">
          {templates.map((t, i) => (
            <button
              className="template-card"
              key={t.id}
              onClick={() => load(i)}
            >
              <div className={`template-art template-art-${i}`}>
                {i === 0 ? (
                  <>
                    <span>STRATA—0001</span>
                    <strong>
                      積<br />層
                    </strong>
                    <b>KŌSŌ</b>
                    <small>CREATIVE TECH STUDIO</small>
                  </>
                ) : i === 1 ? (
                  <>
                    <span>CALIBRATION CHART</span>
                    <i className="preview-glass torus" />
                    <i className="preview-glass sphere" />
                    <span>0° 45° 90°　MOD. 04</span>
                  </>
                ) : (
                  <>
                    <span>FIG. 07 / SLICED GLASS</span>
                    <b>
                      STR
                      <br />
                      ATA
                    </b>
                    <span>STRATA / 07</span>
                  </>
                )}
                <span className="playing-chip">● PLAYING</span>
                <span className="use-template">
                  Use template
                  <Icon name="arrow-up" />
                </span>
              </div>
              <div className="template-caption">
                <h3>
                  {String(i + 1).padStart(2, "0")} / {t.title}
                </h3>
                <p>{t.description}</p>
                <code>
                  {i === 0
                    ? "1080 × 1350 · 3.0 s"
                    : i === 1
                      ? "1920 × 1080 · 4.0 s"
                      : "1080 × 1440 · 4.0 s"}
                </code>
              </div>
            </button>
          ))}
        </div>
        <div className="picker-bottom">
          <div className="blank-canvas">
            <span>Blank canvas</span>
            <SelectField
              label="Ratio"
              value={ratio}
              options={["4:5", "1:1", "9:16", "16:9", "3:4"]}
              onChange={(r) => setRatio(r as typeof ratio)}
            />
            <button
              onClick={() => {
                const p = templates[0].create();
                const [w, h] = ratio.split(":").map(Number);
                p.name = "Untitled";
                p.canvas.aspect = ratio;
                p.canvas.width = ratio === "16:9" ? 1920 : 1080;
                p.canvas.height = (p.canvas.width * h) / w;
                p.layers = [makeLayer("background")];
                p.camera.motion = "static";
                p.view.mode = "2d";
                useEditor.getState().load(p);
                onClose();
              }}
            >
              Create
            </button>
          </div>
          <div className="project-drop">
            <Icon name="folder" />
            Drop a .strata.json project here
          </div>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <p className="picker-hint">
          1 / 2 / 3 to choose · Esc to start with Explode Poster · Your work is
          saved in this browser
        </p>
      </div>
    </Modal>
  );
}
