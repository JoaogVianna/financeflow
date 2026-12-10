package com.financeflow.exception;

import java.util.Map;

public record ApiError(String type, String title, int status, String detail, Map<String, String> errors) {
}
