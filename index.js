export default {
  async fetch(request, env, ctx) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "https://pages.dev",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Credentials": "true",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method === "POST") {
      try {
        const { googleToken } = await request.json();

        // 🛑 خطای اول: توکن اصلاً فرستاده نشده است
        if (!googleToken) {
          return new Response(
            JSON.stringify({ success: false, error: "توکن گوگل یافت نشد" }),
            { status: 400, headers: corsHeaders },
          );
        }

        const FIREBASE_API_KEY = "AIzaSyBLkeR9v79sw5CTxyGJKGjO3MCl-X2xf9A";

        // ارسال به فایربیس
        const firebaseResponse = await fetch(
          `https://googleapis.com{FIREBASE_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              postBody: `id_token=${googleToken}&providerId=google.com`,
              requestUri: "https://pages.dev",
              returnIdToken: true,
              returnSecureToken: true,
            }),
          },
        );

        const firebaseData = await firebaseResponse.json();

        // 🛑 خطای دوم: فایربیس درخواست را رد کرده است (مثلاً ایمیل تکراری با متد دیگر)
        if (firebaseData.error) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "خطای تایید فایربیس",
              details: firebaseData.error.message, // پیام دقیق خطا از سمت فایربیس
            }),
            { status: 400, headers: corsHeaders },
          );
        }

        // ساخت کوکی امن در صورت موفقیت
        const secureCookie = `fb_session=${firebaseData.idToken}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=None`;

        const responseHeaders = new Headers({
          ...corsHeaders,
          "Content-Type": "application/json",
          "Set-Cookie": secureCookie,
        });

        return new Response(
          JSON.stringify({
            success: true,
            user: {
              name: firebaseData.displayName || "کاربر جدید",
              email: firebaseData.email,
              picture: firebaseData.photoUrl || "",
            },
          }),
          { status: 200, headers: responseHeaders },
        );
      } catch (error) {
        // 🛑 خطای سوم: سرور ورکر به مشکل خورده یا شبکه قطع است
        return new Response(
          JSON.stringify({
            success: false,
            error: "خطای داخلی در ورکر کلودفلر",
            details: error.message,
          }),
          { status: 500, headers: corsHeaders },
        );
      }
    }

    return new Response("Not Found", { status: 404 });
  },
};
