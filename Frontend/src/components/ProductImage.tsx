import { useState } from "react";

export default function ProductImage({ url, name }: { url: string; name: string }) {
    const [failed, setFailed] = useState("");
    return url && failed !== url
        ? <img src={url} alt={name} referrerPolicy="no-referrer" className="w-full h-full object-cover" onError={() => setFailed(url)} />
        : <span aria-hidden="true">☕</span>;
}
