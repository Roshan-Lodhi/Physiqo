package com.physiqo.backend.repository;

import com.physiqo.backend.model.UserFollow;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface UserFollowRepository extends MongoRepository<UserFollow, String> {
    List<UserFollow> findByFollowerId(String followerId);
    Optional<UserFollow> findByFollowerIdAndFollowingId(String followerId, String followingId);
}
