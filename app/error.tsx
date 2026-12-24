"use client";

import Link from "next/link";
import { Notice } from "@/components/Notice";
import "@/app/room.css";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Notice title="AI 답을 받지 못했습니다">
      <p className="lead">GenRank.com에서 새 답을 받지 못했고, 저장해 둔 답도 없습니다. 조금 뒤에 다시 열어 주세요. 찜 목록은 그대로 쓸 수 있습니다.</p>
      <div className="acts">
        <button type="button" className="main" onClick={() => { reset(); window.location.reload(); }}>다시 열기</button>
        <Link className="sub" href="/family">찜 목록으로</Link>
      </div>
    </Notice>
  );
}
