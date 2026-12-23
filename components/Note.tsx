/** 단톡방에 가는 글을 보내는 그대로. 주소는 길어서 앞만 보인다 */
export function Note({ text, path = "/family#p=…" }: { text: string; path?: string }) {
  return (
    <figure className="note">
      <figcaption className="sr">단톡방에 가는 글</figcaption>
      <p>{text}</p>
      <small>{typeof window === "undefined" ? "" : `${window.location.host}${path}`}</small>
    </figure>
  );
}
