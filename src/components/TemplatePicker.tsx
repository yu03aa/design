import { autoplayTemplate } from "../engine/transitions";
import { templates } from "../templates";
import { useEditor } from "../store/editor";
import { useClock } from "../engine/clock";
import { Modal } from "./fields";
export function TemplatePicker({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Start with a template" onClose={onClose} wide>
      <p className="modal-description">現在のプロジェクトはUndoで戻せます。</p>
      <div className="template-grid">
        {templates.map((t, i) => (
          <button
            className="template-card"
            key={t.id}
            onClick={() => {
              useEditor.getState().load(t.create());
              useClock.getState().scrub(0);
              if (autoplayTemplate()) useClock.getState().play();
              onClose();
            }}
          >
            <div className={`template-art template-art-${i}`}>
              {i === 0 ? (
                <>
                  <b>KŌHA</b>
                  <strong>創造</strong>
                  <span>FORM × SPACE × MOTION</span>
                </>
              ) : i === 1 ? (
                <>
                  <span>OPTICAL CALIBRATION</span>
                  <b>◎ △</b>
                  <span>FIG.002 / n = 1.50</span>
                </>
              ) : (
                <>
                  <span>LIGHT IN FRAGMENTS</span>
                  <b>GLASS</b>
                  <span>STRATA / MOTION LAB</span>
                </>
              )}
            </div>
            <h3>{t.title}</h3>
            <p>{t.description}</p>
          </button>
        ))}
      </div>
    </Modal>
  );
}
