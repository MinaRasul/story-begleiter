import { useState } from "react";
import type { SceneId } from "../shared/types";
import { Scene } from "./Scenes";

const missing = new Set<string>();

/** Painted illustration file; if it is not there, the built-in painted scene. */
export function Illustration({ src, scene, alt, className }: { src: string; scene: SceneId; alt: string; className?: string }) {
  const [failed, setFailed] = useState(missing.has(src));
  return (
    <div className={`illu ${className ?? ""}`}>
      {failed ? (
        <Scene scene={scene} title={alt} />
      ) : (
        <img
          src={src}
          alt={alt}
          draggable={false}
          onError={() => {
            missing.add(src);
            setFailed(true);
          }}
        />
      )}
    </div>
  );
}
