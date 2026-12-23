package com.physiqo.backend.model;

import com.fasterxml.jackson.annotation.JsonAlias;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "water_intake")
public class WaterIntake {

    @Id
    private String id;

    @Indexed
    private String userId;

    private String date;

    @JsonAlias({"amount_ml", "amount"})
    private Integer amountMl = 0;

    @JsonAlias("time_logged")
    private Instant timeLogged = Instant.now();

    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }

    public Integer getAmountMl() { return amountMl; }
    public void setAmountMl(Integer amountMl) { this.amountMl = amountMl; }

    public Instant getTimeLogged() { return timeLogged; }
    public void setTimeLogged(Instant timeLogged) { this.timeLogged = timeLogged; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
