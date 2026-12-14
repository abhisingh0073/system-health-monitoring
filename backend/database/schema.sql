--
-- PostgreSQL database dump
--


-- Dumped from database version 16.16 (Ubuntu 16.16-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.16 (Ubuntu 16.16-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: agent_commands; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.agent_commands (
    id bigint NOT NULL,
    server_id uuid NOT NULL,
    command_type character varying(50) NOT NULL,
    target_version character varying(50),
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    sent_at timestamp without time zone,
    executed_at timestamp without time zone,
    error_message text
);


--
-- Name: agent_commands_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.agent_commands_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: agent_commands_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.agent_commands_id_seq OWNED BY public.agent_commands.id;


--
-- Name: agent_diagnostics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.agent_diagnostics (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    server_id uuid NOT NULL,
    agent_status character varying(20) DEFAULT 'unknown'::character varying NOT NULL,
    agent_version character varying(50),
    agent_uptime_seconds bigint,
    last_heartbeat timestamp with time zone,
    last_successful_metrics_at timestamp with time zone,
    last_error text,
    error_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: alerts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alerts (
    id bigint NOT NULL,
    server_id uuid NOT NULL,
    alert_type character varying(100) NOT NULL,
    severity character varying(20) NOT NULL,
    message text NOT NULL,
    status character varying(20) DEFAULT 'active'::character varying,
    triggered_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    resolved_at timestamp without time zone,
    service_name character varying(100),
    resolution_reason character varying(50)
);


--
-- Name: alerts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.alerts_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: alerts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.alerts_id_seq OWNED BY public.alerts.id;


--
-- Name: enrollment_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.enrollment_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    token_hash text NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    used_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    server_name character varying(100),
    group_id uuid
);


--
-- Name: metrics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.metrics (
    id bigint NOT NULL,
    server_id uuid NOT NULL,
    cpu_usage numeric(5,2),
    disk_usage numeric(5,2),
    memory_usage numeric(5,2),
    network_in bigint,
    network_out bigint,
    uptime_seconds bigint,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: metrics_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.metrics_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: metrics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.metrics_id_seq OWNED BY public.metrics.id;


--
-- Name: notification_outbox; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notification_outbox (
    id bigint NOT NULL,
    event_type character varying(50) NOT NULL,
    alert_id bigint,
    user_id uuid NOT NULL,
    payload jsonb DEFAULT '{}'::jsonb NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    last_error text,
    locked_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    processed_at timestamp without time zone,
    CONSTRAINT notification_outbox_event_type_check CHECK (((event_type)::text = ANY ((ARRAY['ALERT_CREATED'::character varying, 'ALERT_RESOLVED'::character varying])::text[]))),
    CONSTRAINT notification_outbox_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'processing'::character varying, 'sent'::character varying, 'failed'::character varying, 'skipped'::character varying])::text[])))
);


--
-- Name: notification_outbox_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.notification_outbox_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: notification_outbox_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notification_outbox_id_seq OWNED BY public.notification_outbox.id;


--
-- Name: notification_preferences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notification_preferences (
    id bigint NOT NULL,
    user_id uuid NOT NULL,
    event_type character varying(50) NOT NULL,
    alert_type character varying(100) NOT NULL,
    severity character varying(20) NOT NULL,
    email_enabled boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT notification_preferences_event_type_check CHECK (((event_type)::text = ANY ((ARRAY['ALERT_CREATED'::character varying, 'ALERT_RESOLVED'::character varying])::text[])))
);


--
-- Name: notification_preferences_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.notification_preferences_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: notification_preferences_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notification_preferences_id_seq OWNED BY public.notification_preferences.id;


--
-- Name: server_alert_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.server_alert_settings (
    id bigint NOT NULL,
    server_id uuid NOT NULL,
    cpu_warning_threshold numeric(5,2) DEFAULT 80 NOT NULL,
    cpu_critical_threshold numeric(5,2) DEFAULT 95 NOT NULL,
    memory_warning_threshold numeric(5,2) DEFAULT 80 NOT NULL,
    memory_critical_threshold numeric(5,2) DEFAULT 95 NOT NULL,
    disk_warning_threshold numeric(5,2) DEFAULT 85 NOT NULL,
    disk_critical_threshold numeric(5,2) DEFAULT 95 NOT NULL,
    offline_timeout_seconds integer DEFAULT 120 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT cpu_thresholds_valid CHECK (((cpu_warning_threshold > (0)::numeric) AND (cpu_warning_threshold < cpu_critical_threshold) AND (cpu_critical_threshold <= (100)::numeric))),
    CONSTRAINT disk_thresholds_valid CHECK (((disk_warning_threshold > (0)::numeric) AND (disk_warning_threshold < disk_critical_threshold) AND (disk_critical_threshold <= (100)::numeric))),
    CONSTRAINT memory_thresholds_valid CHECK (((memory_warning_threshold > (0)::numeric) AND (memory_warning_threshold < memory_critical_threshold) AND (memory_critical_threshold <= (100)::numeric))),
    CONSTRAINT offline_timeout_valid CHECK (((offline_timeout_seconds >= 30) AND (offline_timeout_seconds <= 3600)))
);


--
-- Name: server_alert_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.server_alert_settings_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: server_alert_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.server_alert_settings_id_seq OWNED BY public.server_alert_settings.id;


--
-- Name: server_configuration_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.server_configuration_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    server_id uuid,
    server_name_snapshot character varying(255),
    changed_by uuid NOT NULL,
    action character varying(100) NOT NULL,
    old_value jsonb,
    new_value jsonb,
    description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: server_group_alert_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.server_group_alert_settings (
    group_id uuid NOT NULL,
    cpu_warning_threshold numeric(5,2) DEFAULT 80 NOT NULL,
    cpu_critical_threshold numeric(5,2) DEFAULT 95 NOT NULL,
    memory_warning_threshold numeric(5,2) DEFAULT 80 NOT NULL,
    memory_critical_threshold numeric(5,2) DEFAULT 95 NOT NULL,
    disk_warning_threshold numeric(5,2) DEFAULT 85 NOT NULL,
    disk_critical_threshold numeric(5,2) DEFAULT 95 NOT NULL,
    offline_timeout_seconds integer DEFAULT 120 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_group_cpu_thresholds CHECK (((cpu_warning_threshold > (0)::numeric) AND (cpu_warning_threshold < cpu_critical_threshold) AND (cpu_critical_threshold <= (100)::numeric))),
    CONSTRAINT chk_group_disk_thresholds CHECK (((disk_warning_threshold > (0)::numeric) AND (disk_warning_threshold < disk_critical_threshold) AND (disk_critical_threshold <= (100)::numeric))),
    CONSTRAINT chk_group_memory_thresholds CHECK (((memory_warning_threshold > (0)::numeric) AND (memory_warning_threshold < memory_critical_threshold) AND (memory_critical_threshold <= (100)::numeric))),
    CONSTRAINT chk_group_offline_timeout CHECK (((offline_timeout_seconds >= 30) AND (offline_timeout_seconds <= 3600)))
);


--
-- Name: server_groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.server_groups (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    name character varying(80) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: server_maintenance_windows; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.server_maintenance_windows (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    server_id uuid NOT NULL,
    started_at timestamp with time zone NOT NULL,
    ends_at timestamp with time zone NOT NULL,
    reason character varying(500),
    created_by uuid NOT NULL,
    cancelled_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT maintenance_window_valid CHECK ((ends_at > started_at))
);


--
-- Name: servers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.servers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    hostname character varying(225) NOT NULL,
    ip_address character varying(50) NOT NULL,
    os_name character varying(100),
    agent_version character varying(50),
    status character varying(20) DEFAULT 'offline'::character varying,
    last_seen timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    user_id uuid,
    agent_token_hash text,
    agent_token_created_at timestamp with time zone,
    display_name character varying(100),
    lifecycle_status character varying(20) DEFAULT 'active'::character varying NOT NULL,
    group_id uuid,
    description text,
    environment character varying(20),
    tags text[] DEFAULT '{}'::text[] NOT NULL,
    CONSTRAINT servers_environment_check CHECK (((environment IS NULL) OR ((environment)::text = ANY ((ARRAY['Production'::character varying, 'Staging'::character varying, 'Development'::character varying])::text[])))),
    CONSTRAINT servers_lifecycle_status_check CHECK (((lifecycle_status)::text = ANY ((ARRAY['active'::character varying, 'decommissioned'::character varying])::text[])))
);


--
-- Name: services; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.services (
    id bigint NOT NULL,
    server_id uuid NOT NULL,
    service_name character varying(100) NOT NULL,
    status character varying(20) NOT NULL,
    last_checked timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    load_state character varying DEFAULT 'unknown'::character varying NOT NULL,
    active_state character varying DEFAULT 'unknown'::character varying NOT NULL,
    sub_state character varying DEFAULT 'unknown'::character varying NOT NULL,
    is_monitored boolean DEFAULT false NOT NULL,
    expected_state character varying DEFAULT 'running'::character varying NOT NULL,
    first_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    last_state_change_at timestamp with time zone
);


--
-- Name: services_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.services_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: services_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.services_id_seq OWNED BY public.services.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    email character varying(225) NOT NULL,
    password text,
    role character varying(20) DEFAULT 'viewer'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    google_id character varying(255)
);


--
-- Name: agent_commands id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_commands ALTER COLUMN id SET DEFAULT nextval('public.agent_commands_id_seq'::regclass);


--
-- Name: alerts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts ALTER COLUMN id SET DEFAULT nextval('public.alerts_id_seq'::regclass);


--
-- Name: metrics id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.metrics ALTER COLUMN id SET DEFAULT nextval('public.metrics_id_seq'::regclass);


--
-- Name: notification_outbox id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_outbox ALTER COLUMN id SET DEFAULT nextval('public.notification_outbox_id_seq'::regclass);


--
-- Name: notification_preferences id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences ALTER COLUMN id SET DEFAULT nextval('public.notification_preferences_id_seq'::regclass);


--
-- Name: server_alert_settings id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.server_alert_settings ALTER COLUMN id SET DEFAULT nextval('public.server_alert_settings_id_seq'::regclass);


--
-- Name: services id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services ALTER COLUMN id SET DEFAULT nextval('public.services_id_seq'::regclass);


--
-- Name: agent_commands agent_commands_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_commands
    ADD CONSTRAINT agent_commands_pkey PRIMARY KEY (id);


--
-- Name: agent_diagnostics agent_diagnostics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_diagnostics
    ADD CONSTRAINT agent_diagnostics_pkey PRIMARY KEY (id);


--
-- Name: alerts alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_pkey PRIMARY KEY (id);


--
-- Name: enrollment_tokens enrollment_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.enrollment_tokens
    ADD CONSTRAINT enrollment_tokens_pkey PRIMARY KEY (id);


--
-- Name: enrollment_tokens enrollment_tokens_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.enrollment_tokens
    ADD CONSTRAINT enrollment_tokens_token_hash_key UNIQUE (token_hash);


--
-- Name: metrics metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.metrics
    ADD CONSTRAINT metrics_pkey PRIMARY KEY (id);


--
-- Name: notification_outbox notification_outbox_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_outbox
    ADD CONSTRAINT notification_outbox_pkey PRIMARY KEY (id);


--
-- Name: notification_preferences notification_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_pkey PRIMARY KEY (id);


--
-- Name: server_alert_settings server_alert_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.server_alert_settings
    ADD CONSTRAINT server_alert_settings_pkey PRIMARY KEY (id);


--
-- Name: server_alert_settings server_alert_settings_server_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.server_alert_settings
    ADD CONSTRAINT server_alert_settings_server_id_key UNIQUE (server_id);


--
-- Name: server_configuration_history server_configuration_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.server_configuration_history
    ADD CONSTRAINT server_configuration_history_pkey PRIMARY KEY (id);


--
-- Name: server_group_alert_settings server_group_alert_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.server_group_alert_settings
    ADD CONSTRAINT server_group_alert_settings_pkey PRIMARY KEY (group_id);


--
-- Name: server_groups server_groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.server_groups
    ADD CONSTRAINT server_groups_pkey PRIMARY KEY (id);


--
-- Name: server_maintenance_windows server_maintenance_windows_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.server_maintenance_windows
    ADD CONSTRAINT server_maintenance_windows_pkey PRIMARY KEY (id);


--
-- Name: servers servers_agent_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.servers
    ADD CONSTRAINT servers_agent_token_hash_key UNIQUE (agent_token_hash);


--
-- Name: servers servers_ip_address_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.servers
    ADD CONSTRAINT servers_ip_address_key UNIQUE (ip_address);


--
-- Name: servers servers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.servers
    ADD CONSTRAINT servers_pkey PRIMARY KEY (id);


--
-- Name: services services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_pkey PRIMARY KEY (id);


--
-- Name: services services_server_service_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_server_service_unique UNIQUE (server_id, service_name);


--
-- Name: agent_diagnostics unique_agent_diagnostics_server; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_diagnostics
    ADD CONSTRAINT unique_agent_diagnostics_server UNIQUE (server_id);


--
-- Name: notification_outbox unique_notification_event; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_outbox
    ADD CONSTRAINT unique_notification_event UNIQUE (event_type, alert_id, user_id);


--
-- Name: notification_preferences unique_user_notification_preference; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT unique_user_notification_preference UNIQUE (user_id, event_type, alert_type, severity);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: idx_agent_diagnostics_server; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_agent_diagnostics_server ON public.agent_diagnostics USING btree (server_id);


--
-- Name: idx_alerts_severity; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_alerts_severity ON public.alerts USING btree (severity);


--
-- Name: idx_alerts_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_alerts_status ON public.alerts USING btree (status);


--
-- Name: idx_config_history_action; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_config_history_action ON public.server_configuration_history USING btree (action);


--
-- Name: idx_config_history_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_config_history_created_at ON public.server_configuration_history USING btree (created_at DESC);


--
-- Name: idx_config_history_server; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_config_history_server ON public.server_configuration_history USING btree (server_id, created_at DESC);


--
-- Name: idx_config_history_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_config_history_user ON public.server_configuration_history USING btree (changed_by);


--
-- Name: idx_enrollment_token_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_enrollment_token_user ON public.enrollment_tokens USING btree (user_id);


--
-- Name: idx_enrollment_tokens_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_enrollment_tokens_expires ON public.enrollment_tokens USING btree (expires_at);


--
-- Name: idx_maintenance_server_window; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_maintenance_server_window ON public.server_maintenance_windows USING btree (server_id, started_at, ends_at) WHERE (cancelled_at IS NULL);


--
-- Name: idx_metrics_server_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_metrics_server_created ON public.metrics USING btree (server_id, created_at DESC);


--
-- Name: idx_notification_outbox_pending; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_outbox_pending ON public.notification_outbox USING btree (created_at) WHERE ((status)::text = 'pending'::text);


--
-- Name: idx_notification_outbox_processing; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_outbox_processing ON public.notification_outbox USING btree (locked_at) WHERE ((status)::text = 'processing'::text);


--
-- Name: idx_notification_outbox_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_outbox_user ON public.notification_outbox USING btree (user_id);


--
-- Name: idx_notification_preferences_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_preferences_user ON public.notification_preferences USING btree (user_id);


--
-- Name: idx_server_groups_user_name; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_server_groups_user_name ON public.server_groups USING btree (user_id, lower((name)::text));


--
-- Name: idx_servers_group_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_servers_group_id ON public.servers USING btree (group_id);


--
-- Name: idx_servers_hostname; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_servers_hostname ON public.servers USING btree (hostname);


--
-- Name: idx_servers_ip; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_servers_ip ON public.servers USING btree (ip_address);


--
-- Name: idx_services_server; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_services_server ON public.services USING btree (server_id);


--
-- Name: idx_services_server_monitored; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_services_server_monitored ON public.services USING btree (server_id, is_monitored);


--
-- Name: idx_users_google_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_users_google_id ON public.users USING btree (google_id) WHERE (google_id IS NOT NULL);


--
-- Name: unique_active_server_alert; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX unique_active_server_alert ON public.alerts USING btree (server_id, alert_type) WHERE (((status)::text = 'active'::text) AND (service_name IS NULL));


--
-- Name: unique_active_service_alert; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX unique_active_service_alert ON public.alerts USING btree (server_id, alert_type, service_name) WHERE (((status)::text = 'active'::text) AND (service_name IS NOT NULL));


--
-- Name: unique_active_update_command; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX unique_active_update_command ON public.agent_commands USING btree (server_id) WHERE (((command_type)::text = 'UPDATE_AGENT'::text) AND ((status)::text = ANY ((ARRAY['pending'::character varying, 'processing'::character varying])::text[])));


--
-- Name: agent_diagnostics agent_diagnostics_server_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_diagnostics
    ADD CONSTRAINT agent_diagnostics_server_id_fkey FOREIGN KEY (server_id) REFERENCES public.servers(id) ON DELETE CASCADE;


--
-- Name: alerts alerts_server_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_server_id_fkey FOREIGN KEY (server_id) REFERENCES public.servers(id) ON DELETE CASCADE;


--
-- Name: enrollment_tokens enrollment_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.enrollment_tokens
    ADD CONSTRAINT enrollment_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: agent_commands fk_agent_commands_server; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_commands
    ADD CONSTRAINT fk_agent_commands_server FOREIGN KEY (server_id) REFERENCES public.servers(id) ON DELETE CASCADE;


--
-- Name: enrollment_tokens fk_enrollment_token_group; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.enrollment_tokens
    ADD CONSTRAINT fk_enrollment_token_group FOREIGN KEY (group_id) REFERENCES public.server_groups(id) ON DELETE SET NULL;


--
-- Name: metrics metrics_server_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.metrics
    ADD CONSTRAINT metrics_server_id_fkey FOREIGN KEY (server_id) REFERENCES public.servers(id) ON DELETE CASCADE;


--
-- Name: notification_outbox notification_outbox_alert_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_outbox
    ADD CONSTRAINT notification_outbox_alert_id_fkey FOREIGN KEY (alert_id) REFERENCES public.alerts(id) ON DELETE SET NULL;


--
-- Name: notification_outbox notification_outbox_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_outbox
    ADD CONSTRAINT notification_outbox_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: notification_preferences notification_preferences_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: server_alert_settings server_alert_settings_server_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.server_alert_settings
    ADD CONSTRAINT server_alert_settings_server_id_fkey FOREIGN KEY (server_id) REFERENCES public.servers(id) ON DELETE CASCADE;


--
-- Name: server_group_alert_settings server_group_alert_settings_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.server_group_alert_settings
    ADD CONSTRAINT server_group_alert_settings_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.server_groups(id) ON DELETE CASCADE;


--
-- Name: server_groups server_groups_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.server_groups
    ADD CONSTRAINT server_groups_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: server_maintenance_windows server_maintenance_windows_server_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.server_maintenance_windows
    ADD CONSTRAINT server_maintenance_windows_server_id_fkey FOREIGN KEY (server_id) REFERENCES public.servers(id) ON DELETE CASCADE;


--
-- Name: servers servers_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.servers
    ADD CONSTRAINT servers_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.server_groups(id) ON DELETE SET NULL;


--
-- Name: servers servers_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.servers
    ADD CONSTRAINT servers_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: services services_server_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_server_id_fkey FOREIGN KEY (server_id) REFERENCES public.servers(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--
