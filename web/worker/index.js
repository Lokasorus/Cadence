// Cadence's public profile adapter. No user-controlled host, credentials, or journal data.
const assets = __FILES__;
const json = (value, status = 200) =>
  Response.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
async function upstream(url, payload = null) {
  const r = await fetch(url, {
    method: payload ? "POST" : "GET",
    redirect: "error",
    headers: {
      "User-Agent": "CadenceStudy/1.4",
      Accept: "application/json,text/html",
      ...(payload ? { "Content-Type": "application/json" } : {}),
    },
    body: payload ? JSON.stringify(payload) : undefined,
    signal: AbortSignal.timeout(17000),
  });
  if (!r.ok) throw Error("Provider returned HTTP " + r.status);
  if (+r.headers.get("Content-Length") > 12000000)
    throw Error("Response too large");
  return r;
}
async function profile(url) {
  const site = url.searchParams.get("site"),
    user = url.searchParams.get("user") || "";
  if (!/^[\w.-]{1,70}$/.test(user) || /^\.+$/.test(user))
    return json({ error: "Invalid public username" }, 400);
  const h = encodeURIComponent(user),
    solves = {};
  let total = 0;
  function accept(slug, title, url, at = 0, tags = "", difficulty = "") {
    if (!slug || !title) return;
    const id = site + "~" + slug;
    if (solves[id] && solves[id].at >= Number(at)) return;
    solves[id] = {
      site,
      id,
      title: String(title),
      url,
      at: Number(at) || 0,
      tags: String(tags),
      difficulty: String(difficulty),
    };
  }
  if (site === "LeetCode") {
    const { data } = await (
      await upstream("https://leetcode.com/graphql/", {
        query:
          "query($u:String!){recentAcSubmissionList(username:$u,limit:20){title titleSlug timestamp} matchedUser(username:$u){submitStats{acSubmissionNum{difficulty count}}}}",
        variables: { u: user },
      })
    ).json();
    if (!data?.matchedUser) throw Error("Profile unavailable");
    total = data.matchedUser.submitStats.acSubmissionNum.find(
      (x) => x.difficulty === "All",
    )?.count;
    for (const s of data.recentAcSubmissionList)
      accept(
        s.titleSlug,
        s.title,
        "https://leetcode.com/problems/" + s.titleSlug + "/",
        s.timestamp,
      );
  } else if (site === "Codeforces") {
    const data = await (
      await upstream(
        "https://codeforces.com/api/user.status?handle=" +
          h +
          "&from=1&count=10000",
      )
    ).json();
    if (data.status !== "OK") throw Error("Profile unavailable");
    for (const s of data.result)
      if (s.verdict === "OK") {
        let p = s.problem,
          c = String(p.contestId || "");
        accept(
          c + "-" + p.index + (c ? "" : p.name),
          p.name,
          "https://codeforces.com/" +
            (c.length >= 6 ? "gym/" : "contest/") +
            c +
            "/problem/" +
            p.index,
          s.creationTimeSeconds,
          (p.tags || []).join(", "),
          p.rating || "",
        );
      }
  } else if (site === "AtCoder") {
    let from = 0;
    for (let i = 0; i < 5; i++) {
      const a = await (
        await upstream(
          "https://kenkoooo.com/atcoder/atcoder-api/v3/user/submissions?user=" +
            h +
            "&from_second=" +
            from,
        )
      ).json();
      for (const s of a)
        if (s.result === "AC")
          accept(
            s.problem_id,
            s.problem_id,
            "https://atcoder.jp/contests/" +
              s.contest_id +
              "/tasks/" +
              s.problem_id,
            s.epoch_second,
          );
      if (a.length < 500) break;
      from = a.at(-1).epoch_second + 1;
    }
  } else if (site === "GeeksforGeeks") {
    const a = await (
      await upstream(
        "https://practiceapi.geeksforgeeks.org/api/vr/user/problems/submissions/",
        { handle: user, requestType: "getSolvedProblemsList" },
      )
    ).json();
    for (const [level, group] of Object.entries(a.result))
      for (const s of Object.values(group))
        accept(
          s.slug,
          s.pname,
          "https://www.geeksforgeeks.org/problems/" + s.slug + "/1",
          Date.parse(s.user_subtime?.replace(" ", "T") + "+05:30") / 1000,
          "",
          level,
        );
  } else if (site === "CodeChef") {
    const html = await (
      await upstream("https://www.codechef.com/users/" + h)
    ).text();
    const solved = html
      .split("rating-data-section problems-solved")[1]
      ?.split("</section>")[0];
    if (!solved) throw Error("Profile unavailable");
    for (const m of solved.matchAll(
      /<a [^>]*href=["'][^"']*\/problems\/([\w]+)[^"']*["'][^>]*>(.*?)<\/a>/gis,
    ))
      accept(
        m[1],
        m[2].replace(/<[^>]+>/g, "").trim(),
        "https://www.codechef.com/problems/" + m[1],
      );
    total = Number(solved.match(/Total Problems Solved:\s*(\d+)/)?.[1] || 0);
    if (total && !Object.keys(solves).length)
      throw Error("Profile layout changed");
  } else return json({ error: "Unsupported provider" }, 400);
  return json({ solves, total });
}
export default {
  async fetch(request,env) {
    const url = new URL(request.url);
    if(url.pathname.startsWith("/api/") && url.pathname!=="/api/profile"){
      try {return await service(request,env,url)}
      catch {return json({error:"Service unavailable. Your local data is unchanged."},503)}
    }
    if (request.method !== "GET" && request.method !== "HEAD")
      return new Response(null, { status: 405 });
    if (url.pathname === "/api/profile") {
      if (request.headers.get("sec-fetch-site") === "cross-site")
        return json({ error: "Open Cadence first." }, 403);
      try {
        return await profile(url);
      } catch (e) {
        return json(
          {
            error:
              "Profile unavailable or rate limited. Check your handle or import JSON.",
          },
          502,
        );
      }
    }
    const key = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    if (!Object.hasOwn(assets, key))
      return new Response("Not found", { status: 404 });
    const [mime, data] = assets[key];
    const headers = {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "no-cache",
    };
    if (request.method === "HEAD") return new Response(null, { headers });
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    return new Response(
      new Response(bytes).body.pipeThrough(new DecompressionStream("gzip")),
      { headers },
    );
  },
};
