import { Injectable } from "@nestjs/common";
import * as argon2 from "argon2";

@Injectable()
export class PasswordService {
  // Implement password-related logic here, such as hashing and validation
  async hashPassword(password: string): Promise<string> {
    // Implement password hashing logic here
    return argon2.hash(password); // Replace with actual hashing logic
  }

  async verifyPassword(hash: string, password: string): Promise<boolean> {
    // Implement password verification logic here
    return argon2.verify(hash, password); // Replace with actual verification logic
  }

  async issueToken(id: number, role: Role): LoginResult {
    const expiresIn = process.env.JWT_EXPIRES_IN;
    if (!expiresIn) {
      throw new Error("JWT_EXPIRES_IN is not set in the environment (.env)");
    }
    const accessToken = this.jwtService.sign(
      { sub: id, role },
      { expiresIn: expiresIn as SignOptions["expiresIn"] },
    );
    return {
      access_token: accessToken,
      token_type: "Bearer",
      expires_in: expiresIn,
      user: { id, role },
    };
  }
}
