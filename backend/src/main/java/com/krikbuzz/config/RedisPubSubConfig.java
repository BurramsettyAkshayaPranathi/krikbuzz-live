package com.krikbuzz.config;

import com.krikbuzz.service.MatchEventPublisher;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.listener.ChannelTopic;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;
import org.springframework.data.redis.listener.adapter.MessageListenerAdapter;

/**
 * Optional Redis Pub/Sub wiring (G1) activated only when app.redis.enabled=true.
 * Allows running 2+ backend instances sharing live match WebSocket fan-out.
 */
@Configuration
@ConditionalOnProperty(prefix = "app.redis", name = "enabled", havingValue = "true")
public class RedisPubSubConfig {

    @Bean
    public ChannelTopic matchEventsTopic(AppProperties properties) {
        return new ChannelTopic(properties.redis().channel());
    }

    @Bean
    public MessageListenerAdapter matchEventsListenerAdapter(MatchEventPublisher publisher) {
        return new MessageListenerAdapter(publisher, "handleRedisMessage");
    }

    @Bean
    public RedisMessageListenerContainer redisListenerContainer(
            RedisConnectionFactory connectionFactory,
            MessageListenerAdapter adapter,
            ChannelTopic topic) {
        RedisMessageListenerContainer container = new RedisMessageListenerContainer();
        container.setConnectionFactory(connectionFactory);
        container.addMessageListener(adapter, topic);
        return container;
    }
}
