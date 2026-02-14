import { NextResponse } from "next/server";
import { z } from "zod";

/**
 * Standard API Response Interface
 */
interface ApiResponse<T = any> {
	success: boolean;
	data: T | null;
	error: {
		message: string;
		details?: any;
	} | null;
}

/**
 * Success Response Helper
 */
export function successResponse<T>(
	data: T,
	status = 200,
): NextResponse<ApiResponse<T>> {
	return NextResponse.json(
		{
			success: true,
			data,
			error: null,
		},
		{ status },
	);
}

/**
 * Error Response Helper
 */
export function errorResponse(
	message: string,
	status = 500,
	details?: any,
): NextResponse<ApiResponse> {
	return NextResponse.json(
		{
			success: false,
			data: null,
			error: {
				message,
				details,
			},
		},
		{ status },
	);
}

/**
 * Validation Error Response (from Zod)
 */
export function validationErrorResponse(
	error: z.ZodError,
): NextResponse<ApiResponse> {
	return NextResponse.json(
		{
			success: false,
			data: null,
			error: {
				message: "Validation failed",
				details: error.issues,
			},
		},
		{ status: 400 },
	);
}

/**
 * Not Found Error Response
 */
export function notFoundResponse(
	resourceName = "Resource",
): NextResponse<ApiResponse> {
	return NextResponse.json(
		{
			success: false,
			data: null,
			error: {
				message: `${resourceName} not found`,
			},
		},
		{ status: 404 },
	);
}
