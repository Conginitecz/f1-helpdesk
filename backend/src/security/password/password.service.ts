import { Injectable } from "@nestjs/common";
import * as argon2 from "argon2";
import { Role } from "../../auth/roles.enum.js";
import { LoginResult } from "../../auth/auth.service.js";
import type { SignOptions } from "jsonwebtoken";
import { JwtService } from "@nestjs/jwt";

@Injectable()
export class PasswordService {
  constructor(private readonly jwtService: JwtService) {}
  // Implement password-related logic here, such as hashing and validation
  async hashPassword(password: string): Promise<string> {
    // Implement password hashing logic here
    return argon2.hash(password); // Replace with actual hashing logic
  }

  async verifyPassword(hash: string, password: string): Promise<boolean> {
    // Implement password verification logic here
    return argon2.verify(hash, password); // Replace with actual verification logic
  }

  async issueToken(id: number, role: Role): Promise<any> {
    try {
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
    } catch (error: any) {
      throw new Error("Error issuing token: " + error.message);
    }
  }
}
