import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { AVATARS } from "./avatarArt";

const http = httpRouter();

/** Profilfigurene: /profilfigurer/<id>.svg */
http.route({
  pathPrefix: "/profilfigurer/",
  method: "GET",
  handler: httpAction(async (_ctx, req) => {
    const id = new URL(req.url).pathname.slice("/profilfigurer/".length).replace(/\.svg$/, "");
    const avatar = AVATARS.find((a) => a.id === id);
    if (!avatar) return new Response("Finnes ikke", { status: 404 });
    return new Response(avatar.svg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=2592000",
      },
    });
  }),
});

export default http;
