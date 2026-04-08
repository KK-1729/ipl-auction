export default {
  providers: [
    {
      // Replace with your Clerk JWT issuer URL:
      // Clerk Dashboard → JWT Templates → Convex template → Issuer
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN!,
      applicationID: "convex",
    },
  ],
};
