package com.pcmarket.chat.entity;

import java.io.Serializable;
import java.util.UUID;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
public class ConversationParticipantId implements Serializable {
    private UUID conversation;
    private UUID user;
}
