import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { AuthService, LoginResult, MeResponse } from "./auth.service.js";
import { LoginDto } from "./login.dto.js";
import { JwtAuthGuard } from "./jwt-auth.guard.js";
import { CurrentUser } from "./current-user.decorator.js";
import type { AuthenticatedUser } from "./authenticated-user.js";
import { HttpErrorDto } from "../openapi/http-error.dto.js";
import { LoginResultDto, LogoutResultDto, MeResponseDto } from "../openapi/response.dtos.js";
import { ApiJwtAuth, ApiNotFoundError, ApiValidationError } from "../openapi/swagger.decorators.js";

/**
 * docs/development-docs.md §2 authentication endpoints.
 * Email is the login identifier. Wrong email and wrong password return the
 * SAME generic 401 (see AuthService).
 */
@ApiTags("Auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("login")
  @ApiOperation({
    summary: "Sign in with email and password",
    description:
      "Looks up super_admins then admins. Inactive or deleted accounts and unknown credentials all return the same 401.",
  })
  @ApiOkResponse({ type: LoginResultDto })
  @ApiValidationError()
  @ApiUnauthorizedResponse({
    description: "Invalid email or password (generic; does not reveal whether the account exists).",
    type: HttpErrorDto,
  })
  login(@Body() dto: LoginDto): Promise<LoginResult> {
    return this.authService.login(dto.email, dto.password);
  }

  @Post("logout")
  @ApiOperation({
    summary: "Acknowledge logout",
    description:
      "Stateless acknowledgement. The client must discard the JWT; the server keeps no denylist.",
  })
  @ApiOkResponse({ type: LogoutResultDto })
  logout(): { message: string } {
    return this.authService.logout();
  }

  /**
   * Returns the authenticated user's full profile.
   * Protected by JwtAuthGuard (requires valid Bearer token).
   * No RolesGuard — both super_admin and admin roles access their own profile.
   * Used by the frontend:
   *   1. Immediately after login to get display name + location.
   *   2. On page refresh to restore session from the stored token.
   */
  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiJwtAuth()
  @ApiOperation({ summary: "Return the authenticated user profile" })
  @ApiOkResponse({ type: MeResponseDto })
  @ApiNotFoundError("Authenticated user row was not found.")
  getMe(@CurrentUser() user: AuthenticatedUser): Promise<MeResponse> {
    return this.authService.getMe(user.userId, user.role);
  }
}
