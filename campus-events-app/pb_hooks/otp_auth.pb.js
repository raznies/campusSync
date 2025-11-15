/// <reference path="../pb_data/types.d.ts" />

/**
 * Mobile OTP Authentication
 * Handles mobile number verification and OTP-based login
 */

// Generate 6-digit OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Custom endpoint: Send OTP to mobile number
routerAdd("POST", "/api/auth/send-otp", (e) => {
  const data = $apis.requestInfo(e).data;
  const mobile = data.mobile;

  if (!mobile) {
    throw new BadRequestError("Mobile number is required");
  }

  // Validate mobile format (Indian mobile: 10 digits or +91 followed by 10 digits)
  const mobileRegex = /^(\+91)?[6-9]\d{9}$/;
  if (!mobileRegex.test(mobile)) {
    throw new BadRequestError("Invalid mobile number format. Use 10-digit Indian mobile number.");
  }

  try {
    // Clean mobile number (remove +91 if present for storage)
    const cleanMobile = mobile.replace(/^\+91/, "");

    // Check if mobile is registered
    const users = $app.findAllRecords("users", {
      filter: `mobile = "${cleanMobile}"`
    });

    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 10); // OTP valid for 10 minutes

    // Delete old OTPs for this mobile
    const oldOtps = $app.findAllRecords("otp_codes", {
      filter: `mobile = "${cleanMobile}" && verified = false`
    });
    oldOtps.forEach((oldOtp) => {
      $app.delete(oldOtp);
    });

    // Create new OTP record
    const otpRecord = new Record($app.findCollectionByNameOrId("otp_codes"));
    otpRecord.set("mobile", cleanMobile);
    otpRecord.set("code", otp);
    otpRecord.set("expires_at", expiresAt.toISOString());
    otpRecord.set("verified", false);
    otpRecord.set("attempts", 0);
    otpRecord.set("ip_address", $apis.requestInfo(e).remoteIP);

    $app.save(otpRecord);

    // TODO: Integrate with SMS gateway (Twilio, MSG91, etc.)
    // For development, log OTP to console
    console.log(`📱 OTP for ${cleanMobile}: ${otp} (expires in 10 minutes)`);

    // In production, you would send SMS here:
    /*
    const smsResponse = sendSMS(cleanMobile, `Your CampusSync OTP is: ${otp}. Valid for 10 minutes.`);
    if (!smsResponse.success) {
      throw new BadRequestError("Failed to send OTP");
    }
    */

    return e.json(200, {
      success: true,
      message: "OTP sent successfully",
      mobile: cleanMobile,
      expires_in_minutes: 10,
      // For development only - remove in production!
      dev_otp: otp
    });

  } catch (err) {
    throw new BadRequestError("Failed to send OTP: " + err.message);
  }
});

// Custom endpoint: Verify OTP and login/register
routerAdd("POST", "/api/auth/verify-otp", (e) => {
  const data = $apis.requestInfo(e).data;
  const mobile = data.mobile;
  const otp = data.otp;
  const name = data.name; // Required for new users

  if (!mobile || !otp) {
    throw new BadRequestError("Mobile number and OTP are required");
  }

  // Clean mobile number
  const cleanMobile = mobile.replace(/^\+91/, "");

  try {
    // Find valid OTP
    const otpRecords = $app.findAllRecords("otp_codes", {
      filter: `mobile = "${cleanMobile}" && code = "${otp}" && verified = false`,
      sort: "-created"
    });

    if (otpRecords.length === 0) {
      return e.json(400, {
        success: false,
        message: "Invalid OTP"
      });
    }

    const otpRecord = otpRecords[0];

    // Check if OTP expired
    const expiresAt = new Date(otpRecord.get("expires_at"));
    if (expiresAt < new Date()) {
      return e.json(400, {
        success: false,
        message: "OTP expired"
      });
    }

    // Check attempts
    const attempts = otpRecord.get("attempts");
    if (attempts >= 5) {
      return e.json(400, {
        success: false,
        message: "Too many failed attempts. Please request a new OTP."
      });
    }

    // Mark OTP as verified
    otpRecord.set("verified", true);
    $app.save(otpRecord);

    // Check if user exists
    const users = $app.findAllRecords("users", {
      filter: `mobile = "${cleanMobile}"`
    });

    let user;
    let isNewUser = false;

    if (users.length === 0) {
      // Create new user
      if (!name) {
        throw new BadRequestError("Name is required for new user registration");
      }

      const usersCollection = $app.findCollectionByNameOrId("users");
      user = new Record(usersCollection);

      user.set("mobile", cleanMobile);
      user.set("name", name);
      user.set("mobile_verified", true);
      user.set("role", "student");

      // Set a random email (required by auth collection)
      // Users can update this later
      const randomEmail = `${cleanMobile}@campus.temp`;
      user.set("email", randomEmail);

      // Set a random password (won't be used as we use OTP)
      user.setPassword($security.randomString(32));

      user.set("last_login", new Date().toISOString());

      $app.save(user);
      isNewUser = true;

    } else {
      // Existing user
      user = users[0];
      user.set("mobile_verified", true);
      user.set("last_login", new Date().toISOString());
      $app.save(user);
    }

    // Generate auth token
    const token = $tokens.recordAuthToken($app, user);

    return e.json(200, {
      success: true,
      message: isNewUser ? "Registration successful" : "Login successful",
      is_new_user: isNewUser,
      token: token,
      user: {
        id: user.id,
        name: user.get("name"),
        email: user.email(),
        mobile: user.get("mobile"),
        role: user.get("role"),
        campus: user.get("campus"),
        student_id: user.get("student_id"),
        verified: user.get("verified")
      }
    });

  } catch (err) {
    // Increment attempts on failure
    try {
      const otpRecords = $app.findAllRecords("otp_codes", {
        filter: `mobile = "${cleanMobile}" && code = "${otp}"`,
        sort: "-created"
      });
      if (otpRecords.length > 0) {
        const otpRecord = otpRecords[0];
        otpRecord.set("attempts", otpRecord.get("attempts") + 1);
        $app.save(otpRecord);
      }
    } catch (e) {}

    throw new BadRequestError("OTP verification failed: " + err.message);
  }
});

// Custom endpoint: Resend OTP
routerAdd("POST", "/api/auth/resend-otp", (e) => {
  const data = $apis.requestInfo(e).data;
  const mobile = data.mobile;

  if (!mobile) {
    throw new BadRequestError("Mobile number is required");
  }

  const cleanMobile = mobile.replace(/^\+91/, "");

  try {
    // Check rate limiting - allow resend only after 60 seconds
    const recentOtps = $app.findAllRecords("otp_codes", {
      filter: `mobile = "${cleanMobile}"`,
      sort: "-created"
    });

    if (recentOtps.length > 0) {
      const lastOtp = recentOtps[0];
      const lastSent = new Date(lastOtp.created);
      const now = new Date();
      const diffSeconds = (now - lastSent) / 1000;

      if (diffSeconds < 60) {
        return e.json(429, {
          success: false,
          message: `Please wait ${Math.ceil(60 - diffSeconds)} seconds before requesting a new OTP`,
          retry_after_seconds: Math.ceil(60 - diffSeconds)
        });
      }
    }

    // Delete old unverified OTPs
    const oldOtps = $app.findAllRecords("otp_codes", {
      filter: `mobile = "${cleanMobile}" && verified = false`
    });
    oldOtps.forEach((oldOtp) => {
      $app.delete(oldOtp);
    });

    // Generate new OTP
    const otp = generateOTP();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 10);

    const otpRecord = new Record($app.findCollectionByNameOrId("otp_codes"));
    otpRecord.set("mobile", cleanMobile);
    otpRecord.set("code", otp);
    otpRecord.set("expires_at", expiresAt.toISOString());
    otpRecord.set("verified", false);
    otpRecord.set("attempts", 0);
    otpRecord.set("ip_address", $apis.requestInfo(e).remoteIP);

    $app.save(otpRecord);

    console.log(`📱 Resent OTP for ${cleanMobile}: ${otp}`);

    return e.json(200, {
      success: true,
      message: "OTP resent successfully",
      mobile: cleanMobile,
      expires_in_minutes: 10,
      dev_otp: otp // Remove in production
    });

  } catch (err) {
    throw new BadRequestError("Failed to resend OTP: " + err.message);
  }
});

// Cleanup expired OTPs (run periodically)
cronAdd("otp-cleanup", "*/30 * * * *", () => {
  try {
    const now = new Date().toISOString();
    const expiredOtps = $app.findAllRecords("otp_codes", {
      filter: `expires_at < "${now}"`
    });

    let deleted = 0;
    expiredOtps.forEach((otp) => {
      $app.delete(otp);
      deleted++;
    });

    if (deleted > 0) {
      console.log(`🧹 Cleaned up ${deleted} expired OTP codes`);
    }
  } catch (err) {
    console.error("OTP cleanup error:", err);
  }
});

console.log("✅ Mobile OTP authentication hooks loaded");
