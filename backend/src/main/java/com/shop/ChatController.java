package com.shop;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.*;

@RestController
public class ChatController {
  public record ChatRequest(@NotBlank @Size(max = 100) String sessionId, @NotBlank @Size(max = 1000) String message) {}

  private final ChatService chat;
  ChatController(ChatService chat) { this.chat = chat; }

  @PostMapping("/assistant/chat")
  ChatService.Reply chat(@Valid @RequestBody ChatRequest r) { return chat.chat(r.sessionId(), r.message()); }
}